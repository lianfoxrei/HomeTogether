package com.hometogether.memory.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.memory.dto.MemoryDtos.MemoryItem;
import com.hometogether.memory.entity.MediaFile;
import com.hometogether.memory.entity.MemoryMedia;
import com.hometogether.memory.repository.MediaFileRepository;
import com.hometogether.memory.repository.MemoryMediaRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.InputStreamResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class MediaStorageService {

    private static final long MAX_FILE_SIZE_BYTES = 25L * 1024 * 1024; // 25 MB (supports video)
    private static final long SIGNED_URL_TTL_SECONDS = 300L; // 5 minutes
    private static final Pattern SIGNED_MEDIA_PATH = Pattern.compile("^/api/media/download/(\\d+)(?:\\?.*)?$");
    private static volatile MediaStorageService activeInstance;
    private static final Set<String> ALLOWED_IMAGE_MIME = Set.of(
        "image/jpeg", "image/png", "image/webp", "image/gif"
    );
    private static final Set<String> ALLOWED_VIDEO_MIME = Set.of(
        "video/mp4", "video/webm", "video/quicktime"
    );

    public record MediaItem(
        Long id,
        String originalName,
        String mimeType,
        Long fileSize,
        String mediaType,
        String signedUrl,
        Instant expiresAt
    ) {}

    public record ResolvedDownload(
        Resource resource,
        String mimeType,
        String originalName
    ) {}

    private final MediaFileRepository mediaFileRepository;
    private final MemoryMediaRepository memoryMediaRepository;
    private final MemoryService memoryService;
    private final ObjectMapper objectMapper;
    private final Path storageRoot;
    private final byte[] signingKey;
    private final String cloudName;
    private final String cloudinaryApiKey;
    private final String cloudinaryApiSecret;
    private final HttpClient httpClient;

    public MediaStorageService(
        MediaFileRepository mediaFileRepository,
        MemoryMediaRepository memoryMediaRepository,
        MemoryService memoryService,
        ObjectMapper objectMapper,
        @Value("${app.media.local-dir:./storage/media}") String localDir,
        @Value("${app.security.jwt.secret:dev-hometogether-secret-key-at-least-32-bytes-long}") String jwtSecret,
        @Value("${app.cloudinary.cloud-name:}") String cloudName,
        @Value("${app.cloudinary.api-key:}") String cloudinaryApiKey,
        @Value("${app.cloudinary.api-secret:}") String cloudinaryApiSecret
    ) {
        this.mediaFileRepository = mediaFileRepository;
        this.memoryMediaRepository = memoryMediaRepository;
        this.memoryService = memoryService;
        this.objectMapper = objectMapper;
        this.storageRoot = Path.of(localDir).toAbsolutePath().normalize();
        this.signingKey = ("media-sign::" + jwtSecret).getBytes(StandardCharsets.UTF_8);
        this.cloudName = cloudName == null ? "" : cloudName.trim();
        this.cloudinaryApiKey = cloudinaryApiKey == null ? "" : cloudinaryApiKey.trim();
        this.cloudinaryApiSecret = cloudinaryApiSecret == null ? "" : cloudinaryApiSecret.trim();
        this.httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();
        activeInstance = this;
    }

    public String refreshSignedUrl(String rawUrl) {
        if (rawUrl == null || rawUrl.isBlank()) return rawUrl;
        Matcher m = SIGNED_MEDIA_PATH.matcher(rawUrl.trim());
        if (!m.matches()) return rawUrl;
        long mediaId = Long.parseLong(m.group(1));
        long exp = Instant.now().plusSeconds(SIGNED_URL_TTL_SECONDS).getEpochSecond();
        return "/api/media/download/" + mediaId + "?exp=" + exp + "&sig=" + sign(mediaId, exp);
    }

    public static String refreshIfSignedMediaUrl(String rawUrl) {
        MediaStorageService svc = activeInstance;
        return svc == null ? rawUrl : svc.refreshSignedUrl(rawUrl);
    }

    public boolean isCloudinaryConfigured() {
        return !cloudName.isEmpty() && !cloudinaryApiKey.isEmpty() && !cloudinaryApiSecret.isEmpty();
    }

    @Transactional
    public MediaItem uploadMemoryMedia(CurrentUser currentUser, Long memoryId, MultipartFile file) {
        MemoryItem memory = memoryService.getMemory(currentUser, memoryId);
        if (!memory.canEdit()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the memory creator can attach media.");
        }
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File must not be empty.");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "File size exceeds 25 MB limit.");
        }

        String mimeType = file.getContentType() == null ? "" : file.getContentType().toLowerCase();
        String mediaType;
        if (ALLOWED_IMAGE_MIME.contains(mimeType)) {
            mediaType = "IMAGE";
        } else if (ALLOWED_VIDEO_MIME.contains(mimeType)) {
            mediaType = "VIDEO";
        } else {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Unsupported file type. Allowed: JPEG, PNG, WebP, GIF, MP4, WebM, MOV."
            );
        }

        String safeName = sanitizeFilename(file.getOriginalFilename());
        String storageProvider;
        String storageKey;

        if (isCloudinaryConfigured()) {
            storageProvider = "CLOUDINARY";
            storageKey = uploadToCloudinary(file, safeName, mimeType, mediaType, memoryId);
        } else {
            storageProvider = "LOCAL_S3_COMPAT";
            storageKey = uploadToLocalDisk(file, safeName, memoryId);
        }

        MediaFile mf = new MediaFile();
        mf.setUploadedBy(currentUser.userId());
        mf.setStorageProvider(storageProvider);
        mf.setStorageKey(storageKey);
        mf.setOriginalName(safeName);
        mf.setMimeType(mimeType);
        mf.setFileSize(file.getSize());
        mf.setMediaType(mediaType);
        mf = mediaFileRepository.save(mf);

        int nextOrder = memoryMediaRepository.findAllByMemoryIdOrderBySortOrderAscIdAsc(memoryId).size();
        MemoryMedia link = new MemoryMedia();
        link.setMemoryId(memoryId);
        link.setMediaId(mf.getId());
        link.setSortOrder(nextOrder);
        memoryMediaRepository.save(link);

        return toSignedItem(mf);
    }

    @Transactional
    public MediaItem uploadReceiptImage(Long uploaderUserId, Long transactionId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File must not be empty.");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "File size exceeds 25 MB limit.");
        }
        String mimeType = file.getContentType() == null ? "" : file.getContentType().toLowerCase();
        if (!ALLOWED_IMAGE_MIME.contains(mimeType)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Unsupported receipt file type. Allowed: JPEG, PNG, WebP, GIF."
            );
        }

        String safeName = sanitizeFilename(file.getOriginalFilename());
        String storageProvider;
        String storageKey;

        if (isCloudinaryConfigured()) {
            storageProvider = "CLOUDINARY";
            storageKey = uploadToCloudinary(file, safeName, mimeType, "IMAGE", transactionId);
        } else {
            storageProvider = "LOCAL_S3_COMPAT";
            storageKey = uploadToLocalDisk(file, safeName, transactionId);
        }

        MediaFile mf = new MediaFile();
        mf.setUploadedBy(uploaderUserId);
        mf.setStorageProvider(storageProvider);
        mf.setStorageKey(storageKey);
        mf.setOriginalName(safeName);
        mf.setMimeType(mimeType);
        mf.setFileSize(file.getSize());
        mf.setMediaType("IMAGE");
        mf = mediaFileRepository.save(mf);
        return toSignedItem(mf);
    }

    @Transactional
    public MediaItem uploadAvatarImage(Long uploaderUserId, Long scopeId, MultipartFile file) {
        return uploadReceiptImage(uploaderUserId, scopeId, file);
    }

    @Transactional
    public MediaItem uploadAlbumFile(Long uploaderUserId, Long albumId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File must not be empty.");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "File size exceeds 25 MB limit.");
        }
        String mimeType = file.getContentType() == null ? "" : file.getContentType().toLowerCase();
        String mediaType;
        if (ALLOWED_IMAGE_MIME.contains(mimeType)) {
            mediaType = "IMAGE";
        } else if (ALLOWED_VIDEO_MIME.contains(mimeType)) {
            mediaType = "VIDEO";
        } else {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Unsupported file type. Allowed: JPEG, PNG, WebP, GIF, MP4, WebM, MOV."
            );
        }

        String safeName = sanitizeFilename(file.getOriginalFilename());
        String storageProvider;
        String storageKey;
        if (isCloudinaryConfigured()) {
            storageProvider = "CLOUDINARY";
            storageKey = uploadToCloudinary(file, safeName, mimeType, mediaType, albumId);
        } else {
            storageProvider = "LOCAL_S3_COMPAT";
            storageKey = uploadToLocalDisk(file, safeName, albumId);
        }

        MediaFile mf = new MediaFile();
        mf.setUploadedBy(uploaderUserId);
        mf.setStorageProvider(storageProvider);
        mf.setStorageKey(storageKey);
        mf.setOriginalName(safeName);
        mf.setMimeType(mimeType);
        mf.setFileSize(file.getSize());
        mf.setMediaType(mediaType);
        mf = mediaFileRepository.save(mf);
        return toSignedItem(mf);
    }

    @Transactional
    public void markMediaFileDeleted(Long mediaFileId) {
        if (mediaFileId == null) return;
        mediaFileRepository.findByIdAndDeletedAtIsNull(mediaFileId).ifPresent(mf -> {
            mf.setDeletedAt(Instant.now());
            mediaFileRepository.save(mf);
            if ("LOCAL_S3_COMPAT".equals(mf.getStorageProvider()) && mf.getStorageKey() != null) {
                try {
                    Path target = storageRoot.resolve(mf.getStorageKey()).normalize();
                    if (target.startsWith(storageRoot)) {
                        Files.deleteIfExists(target);
                    }
                } catch (IOException ignored) {
                    // safe cleanup
                }
            }
        });
    }

    @Transactional(readOnly = true)
    public MediaItem buildSignedItemForMedia(MediaFile mf) {
        return toSignedItem(mf);
    }

    @Transactional(readOnly = true)
    public String buildSignedUrlForMedia(Long mediaId) {
        if (mediaId == null) return null;
        return mediaFileRepository.findByIdAndDeletedAtIsNull(mediaId)
            .map(mf -> toSignedItem(mf).signedUrl())
            .orElse(null);
    }

    @Transactional(readOnly = true)
    public List<MediaItem> listMemoryMedia(CurrentUser currentUser, Long memoryId) {
        // Enforces PRIVATE / FAMILY / GENEALOGY / CUSTOM authorization before issuing signed URLs
        memoryService.getMemory(currentUser, memoryId);
        List<MemoryMedia> links = memoryMediaRepository.findAllByMemoryIdOrderBySortOrderAscIdAsc(memoryId);
        return links.stream()
            .map(l -> mediaFileRepository.findByIdAndDeletedAtIsNull(l.getMediaId()).orElse(null))
            .filter(Objects::nonNull)
            .map(this::toSignedItem)
            .toList();
    }

    @Transactional
    public Map<String, String> deleteMemoryMedia(CurrentUser currentUser, Long memoryId, Long mediaId) {
        MemoryItem memory = memoryService.getMemory(currentUser, memoryId);
        if (!memory.canEdit()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the memory creator can remove media.");
        }
        MemoryMedia link = memoryMediaRepository.findByMemoryIdAndMediaId(memoryId, mediaId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Media not found in this memory."));
        memoryMediaRepository.delete(link);
        mediaFileRepository.findByIdAndDeletedAtIsNull(mediaId).ifPresent(mf -> {
            mf.setDeletedAt(Instant.now());
            mediaFileRepository.save(mf);
        });
        return Map.of("message", "Media removed.");
    }

    @Transactional(readOnly = true)
    public ResolvedDownload resolveSignedDownload(Long mediaId, long expEpochSeconds, String signature) {
        if (signature == null || signature.isBlank() || Instant.now().getEpochSecond() > expEpochSeconds) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Signed URL has expired or is invalid.");
        }
        String expected = sign(mediaId, expEpochSeconds);
        if (!MessageDigest.isEqual(
            expected.getBytes(StandardCharsets.UTF_8),
            signature.getBytes(StandardCharsets.UTF_8)
        )) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Invalid media signature.");
        }

        MediaFile mf = mediaFileRepository.findByIdAndDeletedAtIsNull(mediaId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Media file not found."));

        if ("CLOUDINARY".equals(mf.getStorageProvider())) {
            try {
                HttpRequest req = HttpRequest.newBuilder(URI.create(mf.getStorageKey()))
                    .GET()
                    .timeout(Duration.ofSeconds(30))
                    .build();
                HttpResponse<InputStream> res = httpClient.send(req, HttpResponse.BodyHandlers.ofInputStream());
                if (res.statusCode() >= 200 && res.statusCode() < 300) {
                    return new ResolvedDownload(new InputStreamResource(res.body()), mf.getMimeType(), mf.getOriginalName());
                }
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Failed to retrieve media from Cloudinary.");
            } catch (ResponseStatusException ex) {
                throw ex;
            } catch (Exception ex) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Error streaming media from Cloudinary.");
            }
        }

        Path target = storageRoot.resolve(mf.getStorageKey()).normalize();
        if (!target.startsWith(storageRoot) || !Files.exists(target)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Stored media content not found.");
        }
        return new ResolvedDownload(new FileSystemResource(target), mf.getMimeType(), mf.getOriginalName());
    }

    private String uploadToCloudinary(
        MultipartFile file,
        String safeName,
        String mimeType,
        String mediaType,
        Long memoryId
    ) {
        String resourceType = "VIDEO".equals(mediaType) ? "video" : "image";
        String folder = "hometogether/memories/" + memoryId;
        long timestamp = Instant.now().getEpochSecond();
        String toSign = "folder=" + folder + "&timestamp=" + timestamp + cloudinaryApiSecret;
        String signature = sha1Hex(toSign);

        String boundary = "----HomeTogetherBoundary" + UUID.randomUUID().toString().replace("-", "");
        try {
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            writeFormField(baos, boundary, "api_key", cloudinaryApiKey);
            writeFormField(baos, boundary, "folder", folder);
            writeFormField(baos, boundary, "timestamp", String.valueOf(timestamp));
            writeFormField(baos, boundary, "signature", signature);
            writeFileField(baos, boundary, "file", safeName, mimeType, file.getBytes());
            baos.write(("--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8));

            URI uri = URI.create("https://api.cloudinary.com/v1_1/" + cloudName + "/" + resourceType + "/upload");
            HttpRequest request = HttpRequest.newBuilder(uri)
                .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                .timeout(Duration.ofSeconds(60))
                .POST(HttpRequest.BodyPublishers.ofByteArray(baos.toByteArray()))
                .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Cloudinary upload failed.");
            }
            JsonNode root = objectMapper.readTree(response.body());
            String secureUrl = root.path("secure_url").asText("");
            if (secureUrl.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Cloudinary did not return a media URL.");
            }
            return secureUrl;
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Failed to upload media to Cloudinary.");
        }
    }

    private String uploadToLocalDisk(MultipartFile file, String safeName, Long memoryId) {
        String ext = extractExtension(safeName);
        String storageKey = "memories/" + memoryId + "/" + UUID.randomUUID() + ext;
        try {
            Path target = storageRoot.resolve(storageKey).normalize();
            if (!target.startsWith(storageRoot)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid file path.");
            }
            Files.createDirectories(target.getParent());
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            return storageKey;
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store media file.");
        }
    }

    private void writeFormField(ByteArrayOutputStream out, String boundary, String name, String value) throws IOException {
        out.write(("--" + boundary + "\r\n").getBytes(StandardCharsets.UTF_8));
        out.write(("Content-Disposition: form-data; name=\"" + name + "\"\r\n\r\n").getBytes(StandardCharsets.UTF_8));
        out.write((value + "\r\n").getBytes(StandardCharsets.UTF_8));
    }

    private void writeFileField(
        ByteArrayOutputStream out,
        String boundary,
        String name,
        String filename,
        String contentType,
        byte[] bytes
    ) throws IOException {
        out.write(("--" + boundary + "\r\n").getBytes(StandardCharsets.UTF_8));
        out.write(("Content-Disposition: form-data; name=\"" + name + "\"; filename=\"" + filename + "\"\r\n").getBytes(StandardCharsets.UTF_8));
        out.write(("Content-Type: " + contentType + "\r\n\r\n").getBytes(StandardCharsets.UTF_8));
        out.write(bytes);
        out.write("\r\n".getBytes(StandardCharsets.UTF_8));
    }

    private String sha1Hex(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-1");
            return HexFormat.of().formatHex(md.digest(input.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) {
            throw new IllegalStateException("SHA-1 unavailable", ex);
        }
    }

    private MediaItem toSignedItem(MediaFile mf) {
        Instant expiresAt = Instant.now().plusSeconds(SIGNED_URL_TTL_SECONDS);
        long exp = expiresAt.getEpochSecond();
        String sig = sign(mf.getId(), exp);
        String url = "/api/media/download/" + mf.getId() + "?exp=" + exp + "&sig=" + sig;
        return new MediaItem(
            mf.getId(),
            mf.getOriginalName(),
            mf.getMimeType(),
            mf.getFileSize(),
            mf.getMediaType(),
            url,
            expiresAt
        );
    }

    private String sign(Long mediaId, long expEpochSeconds) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(signingKey, "HmacSHA256"));
            byte[] raw = mac.doFinal((mediaId + ":" + expEpochSeconds).getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to sign media URL", ex);
        }
    }

    private String sanitizeFilename(String name) {
        if (name == null || name.isBlank()) return "upload.bin";
        String cleaned = Path.of(name).getFileName().toString().replaceAll("[^a-zA-Z0-9._-]", "_");
        return cleaned.length() > 180 ? cleaned.substring(0, 180) : cleaned;
    }

    private String extractExtension(String filename) {
        int idx = filename.lastIndexOf('.');
        if (idx < 0 || idx == filename.length() - 1) return "";
        String ext = filename.substring(idx).toLowerCase();
        return ext.length() <= 10 ? ext : "";
    }
}
