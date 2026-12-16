package com.virtualtune.config;

import com.virtualtune.security.SubscriptionGuardInterceptor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebMvcConfig implements WebMvcConfigurer {

    private final SubscriptionGuardInterceptor subscriptionGuardInterceptor;

    public WebMvcConfig(SubscriptionGuardInterceptor subscriptionGuardInterceptor) {
        this.subscriptionGuardInterceptor = subscriptionGuardInterceptor;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(subscriptionGuardInterceptor)
                .addPathPatterns("/api/**");
    }
}
