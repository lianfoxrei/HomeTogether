package com.hometogether.auth.security;

public record CurrentUser(
    Long userId,
    String email,
    Long sessionId
) {}
