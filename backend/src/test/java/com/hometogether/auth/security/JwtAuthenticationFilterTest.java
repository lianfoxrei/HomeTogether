package com.hometogether.auth.security;

import com.hometogether.auth.entity.User;
import com.hometogether.auth.entity.UserSession;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.auth.repository.UserSessionRepository;
import com.hometogether.auth.service.JwtTokenService;
import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class JwtAuthenticationFilterTest {

    @Mock private UserSessionRepository userSessionRepository;
    @Mock private UserRepository userRepository;
    @Mock private FilterChain filterChain;

    private JwtTokenService jwtTokenService;
    private JwtAuthenticationFilter filter;
    private User activeUser;
    private UserSession activeSession;

    @BeforeEach
    void setUp() {
        SecurityContextHolder.clearContext();
        jwtTokenService = new JwtTokenService(
            "test-secret-key-for-hometogether-jwt-at-least-32-bytes",
            3600, 259200, 604800
        );
        filter = new JwtAuthenticationFilter(jwtTokenService, userSessionRepository, userRepository);

        activeUser = new User();
        ReflectionTestUtils.setField(activeUser, "id", 10L);
        activeUser.setEmail("member@example.com");
        activeUser.setStatus("ACTIVE");

        activeSession = new UserSession();
        ReflectionTestUtils.setField(activeSession, "id", 77L);
        activeSession.setUserId(10L);
        activeSession.setExpiresAt(Instant.now().plusSeconds(3600));
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void setsAuthenticationWhenTokenSessionAndUserAreValid() throws Exception {
        String token = jwtTokenService.createAccessToken(activeUser, 77L);
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer " + token);
        MockHttpServletResponse response = new MockHttpServletResponse();
        when(userSessionRepository.findByIdAndUserId(77L, 10L)).thenReturn(Optional.of(activeSession));
        when(userRepository.findById(10L)).thenReturn(Optional.of(activeUser));

        filter.doFilterInternal(request, response, filterChain);

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        assertThat(auth).isNotNull();
        assertThat(auth.getPrincipal()).isEqualTo(new CurrentUser(10L, "member@example.com", 77L));
        verify(filterChain).doFilter(request, response);
    }

    @Test
    void leavesContextEmptyWhenSessionIsRevoked() throws Exception {
        activeSession.setRevokedAt(Instant.now().minusSeconds(5));
        String token = jwtTokenService.createAccessToken(activeUser, 77L);
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer " + token);
        when(userSessionRepository.findByIdAndUserId(77L, 10L)).thenReturn(Optional.of(activeSession));

        filter.doFilterInternal(request, new MockHttpServletResponse(), filterChain);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
    }

    @Test
    void leavesContextEmptyWhenUserIsLocked() throws Exception {
        activeUser.setStatus("LOCKED");
        String token = jwtTokenService.createAccessToken(activeUser, 77L);
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer " + token);
        when(userSessionRepository.findByIdAndUserId(77L, 10L)).thenReturn(Optional.of(activeSession));
        when(userRepository.findById(10L)).thenReturn(Optional.of(activeUser));

        filter.doFilterInternal(request, new MockHttpServletResponse(), filterChain);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
    }

    @Test
    void leavesContextEmptyWhenHeaderMissing() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();

        filter.doFilterInternal(request, new MockHttpServletResponse(), filterChain);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
    }
}
