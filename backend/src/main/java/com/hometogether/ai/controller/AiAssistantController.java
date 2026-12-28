package com.hometogether.ai.controller;

import com.hometogether.ai.service.AiAssistantService;
import com.hometogether.ai.service.AiAssistantService.ChatRequest;
import com.hometogether.ai.service.AiAssistantService.ChatResponse;
import com.hometogether.auth.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ai")
public class AiAssistantController {

    private final AiAssistantService aiAssistantService;

    public AiAssistantController(AiAssistantService aiAssistantService) {
        this.aiAssistantService = aiAssistantService;
    }

    @PostMapping("/chat")
    public ChatResponse chat(
        @AuthenticationPrincipal CurrentUser user,
        @Valid @RequestBody ChatRequest request
    ) {
        return aiAssistantService.chat(user, request);
    }
}
