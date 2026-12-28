package com.hometogether.auth.security;

import com.hometogether.auth.entity.User;
import com.hometogether.auth.entity.UserSession;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.auth.repository.UserSessionRepository;
import com.hometogether.auth.service.JwtTokenService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtTokenService jwtTokenService;
    private final UserSessionRepository userSessionRepository;
    private final UserRepository userRepository;

    public JwtAuthenticationFilter(
        JwtTokenService jwtTokenService,
        UserSessionRepository userSessionRepository,
        UserRepository userRepository
    ) {
        this.jwtTokenService = jwtTokenService;
        this.userSessionRepository = userSessionRepository;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(
        HttpServletRequest request,
        HttpServletResponse response,
        FilterChain filterChain
    ) throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ") && SecurityContextHolder.getContext().getAuthentication() == null) {
            String rawToken = header.substring(7).trim();
            Optional<CurrentUser> parsed = jwtTokenService.parseAccessToken(rawToken);
            if (parsed.isPresent() && isSessionAndUserActive(parsed.get())) {
                CurrentUser principal = parsed.get();
                UsernamePasswordAuthenticationToken auth =
                    new UsernamePasswordAuthenticationToken(principal, null, List.of());
                auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                SecurityContextHolder.getContext().setAuthentication(auth);
            }
        }
        filterChain.doFilter(request, response);
    }

    private boolean isSessionAndUserActive(CurrentUser principal) {
        if (principal.userId() == null || principal.sessionId() == null) {
            return false;
        }
        Optional<UserSession> optSession = userSessionRepository.findByIdAndUserId(principal.sessionId(), principal.userId());
        if (optSession.isEmpty()) {
            return false;
        }
        UserSession session = optSession.get();
        Instant now = Instant.now();
        if (session.getRevokedAt() != null || session.getExpiresAt() == null || session.getExpiresAt().isBefore(now)) {
            return false;
        }
        Optional<User> optUser = userRepository.findById(principal.userId());
        return optUser
            .map(u -> "ACTIVE".equals(u.getStatus()) && u.getDeletedAt() == null)
            .orElse(false);
    }
}
