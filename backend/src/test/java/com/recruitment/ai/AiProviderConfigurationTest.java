package com.recruitment.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;

import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertEquals;

class AiProviderConfigurationTest {
    private final ApplicationContextRunner contextRunner = new ApplicationContextRunner()
            .withUserConfiguration(ProviderConfiguration.class)
            .withPropertyValues(
                    "app.ai.provider=gemini",
                    "app.ai.fallback-provider=ollama",
                    "app.gemini.api-key=test-key",
                    "app.gemini.model=test-gemini",
                    "app.gemini.fallback-models=",
                    "app.ollama.base-url=https://ollama.example",
                    "app.ollama.model=test-ollama",
                    "app.ollama.interview-model=test-ollama");

    @Test
    void registersBothProvidersAndRoutesAiServiceCallsThroughPrimaryRouter() {
        contextRunner.run(context -> {
            assertEquals(1, context.getBeansOfType(GeminiService.class).size());
            assertEquals(1, context.getBeansOfType(OllamaService.class).size());
            assertSame(context.getBean(AiServiceRouter.class), context.getBean(AiService.class));
        });
    }

    @Test
    void keepsGeminiAvailableForChatWhenOtherAiFeaturesUseOllama() {
        contextRunner.withPropertyValues("app.ai.provider=ollama", "app.ai.fallback-provider=")
                .run(context -> {
                    assertEquals(1, context.getBeansOfType(GeminiService.class).size());
                    assertEquals(1, context.getBeansOfType(OllamaService.class).size());
                    assertSame(context.getBean(AiServiceRouter.class), context.getBean(AiService.class));
                });
    }

    @Configuration(proxyBeanMethods = false)
    @Import({AiServiceRouter.class, GeminiService.class, OllamaService.class})
    static class ProviderConfiguration {
        @Bean
        ObjectMapper objectMapper() {
            return new ObjectMapper();
        }
    }
}
