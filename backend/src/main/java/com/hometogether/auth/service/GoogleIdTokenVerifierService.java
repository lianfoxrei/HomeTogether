package com.hometogether.auth.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Set;

@Service
public class GoogleIdTokenVerifierService {

    private static final Set<String> VALID_ISSUERS = Set.of(
        "https://accounts.google.com",
        "accounts.google.com"
    );

    private final String googleClientId;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public GoogleIdTokenVerifierService(
        @Value("${app.security.google.client-id:}") String googleClientId,
        ObjectMapper objectMapper
    ) {
        this.googleClientId = googleClientId == null ? "" : googleClientId.trim();
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(6))
            .build();
    }

    public String getGoogleClientId() {
        return googleClientId;
    }

    public boolean isConfigured() {
        return !googleClientId.isBlank();
    }

    public VerifiedGoogleAccount verify(String idToken) {
        if (!isConfigured()) {
            throw new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Google Sign-In is not configured on the server yet (GOOGLE_CLIENT_ID is empty)."
            );
        }

        try {
            String encoded = URLEncoder.encode(idToken, StandardCharsets.UTF_8);
            HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create("https://oauth2.googleapis.com/tokeninfo?id_token=" + encoded))
                .timeout(Duration.ofSeconds(8))
                .GET()
                .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid Google ID token.");
            }

            JsonNode body = objectMapper.readTree(response.body());
            String iss = body.path("iss").asText("");
            String aud = body.path("aud").asText("");
            String sub = body.path("sub").asText("");
            String email = body.path("email").asText("");
            boolean emailVerified = "true".equalsIgnoreCase(body.path("email_verified").asText("false"));
            long exp = body.path("exp").asLong(0);

            if (!VALID_ISSUERS.contains(iss)
                || !googleClientId.equals(aud)
                || sub.isBlank()
                || email.isBlank()
                || exp <= Instant.now().getEpochSecond()) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Google ID token verification failed.");
            }

            String fullName = body.path("name").asText("");
            if (fullName.isBlank()) {
                fullName = email.substring(0, email.indexOf('@'));
            }
            String picture = body.path("picture").asText(null);

            return new VerifiedGoogleAccount(sub, email.toLowerCase(), emailVerified, fullName, picture);
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Unable to verify Google ID token.");
        }
    }

    public record VerifiedGoogleAccount(
        String sub,
        String email,
        boolean emailVerified,
        String fullName,
        String avatarUrl
    ) {}
}
