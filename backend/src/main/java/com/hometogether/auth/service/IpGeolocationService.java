package com.hometogether.auth.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

@Service
public class IpGeolocationService {

    public record GeoLocation(
        String country,
        String region,
        String city,
        String source
    ) {
        public static GeoLocation unknown() {
            return new GeoLocation(null, null, null, "UNKNOWN");
        }
    }

    private final boolean enabled;
    private final String endpointTemplate;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public IpGeolocationService(
        @Value("${app.geoip.enabled:true}") boolean enabled,
        @Value("${app.geoip.endpoint:http://ip-api.com/json/%s?fields=status,country,regionName,city}") String endpointTemplate,
        ObjectMapper objectMapper
    ) {
        this.enabled = enabled;
        this.endpointTemplate = endpointTemplate;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofMillis(1200))
            .build();
    }

    public GeoLocation resolve(String ipAddress) {
        if (!enabled || ipAddress == null || ipAddress.isBlank() || isPrivateOrLoopback(ipAddress)) {
            return GeoLocation.unknown();
        }
        try {
            String encodedIp = URLEncoder.encode(ipAddress.trim(), StandardCharsets.UTF_8);
            URI uri = URI.create(String.format(endpointTemplate, encodedIp));
            HttpRequest request = HttpRequest.newBuilder(uri)
                .GET()
                .timeout(Duration.ofMillis(1500))
                .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200 || response.body() == null) {
                return GeoLocation.unknown();
            }
            JsonNode root = objectMapper.readTree(response.body());
            if (!"success".equalsIgnoreCase(root.path("status").asText())) {
                return GeoLocation.unknown();
            }
            String country = trimMax(root.path("country").asText(null), 100);
            String region = trimMax(root.path("regionName").asText(null), 120);
            String city = trimMax(root.path("city").asText(null), 120);
            if (country == null && region == null && city == null) {
                return GeoLocation.unknown();
            }
            return new GeoLocation(country, region, city, "IP_GEOLOCATION");
        } catch (Exception ignored) {
            // SRS 23.6: Geolocation failure must never block authentication
            return GeoLocation.unknown();
        }
    }

    boolean isPrivateOrLoopback(String ip) {
        String s = ip.trim().toLowerCase();
        return s.equals("127.0.0.1")
            || s.equals("::1")
            || s.equals("0:0:0:0:0:0:0:1")
            || s.equals("localhost")
            || s.startsWith("10.")
            || s.startsWith("192.168.")
            || s.startsWith("169.254.")
            || s.startsWith("fc")
            || s.startsWith("fd")
            || s.startsWith("fe80:")
            || s.matches("^172\\.(1[6-9]|2\\d|3[01])\\..*");
    }

    private String trimMax(String val, int max) {
        if (val == null || val.isBlank()) return null;
        String t = val.trim();
        return t.length() > max ? t.substring(0, max) : t;
    }
}
