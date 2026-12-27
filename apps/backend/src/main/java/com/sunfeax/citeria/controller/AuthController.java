package com.sunfeax.citeria.controller;

import java.time.Duration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sunfeax.citeria.dto.auth.AuthSessionDto;
import com.sunfeax.citeria.dto.auth.LoginRequestDto;
import com.sunfeax.citeria.dto.auth.AuthResponseDto;
import com.sunfeax.citeria.dto.auth.DemoLoginRequestDto;
import com.sunfeax.citeria.dto.auth.GoogleLoginRequestDto;
import com.sunfeax.citeria.dto.auth.GoogleRegisterRequestDto;
import com.sunfeax.citeria.dto.auth.RegisterRequestDto;
import com.sunfeax.citeria.dto.auth.TokenResponseDto;
import com.sunfeax.citeria.exception.UnauthorizedException;
import com.sunfeax.citeria.service.AuthService;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private static final String REFRESH_COOKIE_NAME = "refresh_token";
    private static final String REFRESH_COOKIE_PATH = "/api/auth";

    private final AuthService authService;

    @Value("${app.jwt.refreshExpiration}")
    private long refreshTokenDuration;

    @Value("${app.jwt.refreshCookieSecure:false}")
    private boolean refreshCookieSecure;

    @PostMapping("/register")
    public ResponseEntity<AuthResponseDto> register(
        @RequestBody RegisterRequestDto request,
        HttpServletResponse response
    ) {
        AuthSessionDto session = authService.register(request);
        addRefreshCookie(response, session.refreshToken());

        return ResponseEntity.status(HttpStatus.CREATED).body(session.response());
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponseDto> login(
        @Valid @RequestBody LoginRequestDto request,
        HttpServletResponse response
    ) {
        AuthSessionDto session = authService.login(request);
        addRefreshCookie(response, session.refreshToken());
        return ResponseEntity.ok(session.response());
    }

    @PostMapping("/google")
    public ResponseEntity<AuthResponseDto> loginWithGoogle(
        @Valid @RequestBody GoogleLoginRequestDto request,
        HttpServletResponse response
    ) {
        AuthSessionDto session = authService.loginWithGoogle(request);
        addRefreshCookie(response, session.refreshToken());
        return ResponseEntity.ok(session.response());
    }

    @PostMapping("/google/register")
    public ResponseEntity<AuthResponseDto> registerWithGoogle(
        @Valid @RequestBody GoogleRegisterRequestDto request,
        HttpServletResponse response
    ) {
        AuthSessionDto session = authService.registerWithGoogle(request);
        addRefreshCookie(response, session.refreshToken());
        return ResponseEntity.status(HttpStatus.CREATED).body(session.response());
    }

    @PostMapping("/demo")
    public ResponseEntity<AuthResponseDto> loginAsDemo(
        @Valid @RequestBody DemoLoginRequestDto request,
        HttpServletResponse response
    ) {
        AuthSessionDto session = authService.loginAsDemo(request);
        addRefreshCookie(response, session.refreshToken());
        return ResponseEntity.status(HttpStatus.CREATED).body(session.response());
    }

    @PostMapping("/demo/switch")
    public ResponseEntity<AuthResponseDto> switchDemoRole(HttpServletResponse response) {
        AuthSessionDto session = authService.switchDemoRole();
        addRefreshCookie(response, session.refreshToken());
        return ResponseEntity.ok(session.response());
    }

    @PostMapping("/refresh")
    public ResponseEntity<TokenResponseDto> refresh(
        @CookieValue(name = REFRESH_COOKIE_NAME, required = false) String refreshToken,
        HttpServletResponse response
    ) {
        if (refreshToken == null || refreshToken.isBlank()) {
            throw new UnauthorizedException("Refresh token is missing.");
        }

        AuthSessionDto session = authService.refresh(refreshToken);
        addRefreshCookie(response, session.refreshToken());

        TokenResponseDto tokenResponse = new TokenResponseDto(
            session.response().accessToken(),
            session.response().tokenType()
        );

        return ResponseEntity.ok(tokenResponse);
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
        @CookieValue(name = REFRESH_COOKIE_NAME, required = false) String refreshToken,
        HttpServletResponse response
    ) {
        if (refreshToken != null && !refreshToken.isBlank()) {
            authService.logout(refreshToken);
        }
        clearRefreshCookie(response);
        return ResponseEntity.noContent().build();
    }

    private void addRefreshCookie(HttpServletResponse response, String refreshToken) {
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE_NAME, refreshToken)
            .httpOnly(true)
            .secure(refreshCookieSecure)
            .sameSite("Lax")
            .path(REFRESH_COOKIE_PATH)
            .maxAge(Duration.ofMillis(refreshTokenDuration))
            .build();

        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private void clearRefreshCookie(HttpServletResponse response) {
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE_NAME, "")
            .httpOnly(true)
            .secure(refreshCookieSecure)
            .sameSite("Lax")
            .path(REFRESH_COOKIE_PATH)
            .maxAge(Duration.ZERO)
            .build();

        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}
