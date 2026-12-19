package com.virtualtune;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class VirtualTuneApplication {

    private static final Logger log = LoggerFactory.getLogger(VirtualTuneApplication.class);

    public static void main(String[] args) {
        System.setProperty("spring.classformat.ignore", "true");
        SpringApplication.run(VirtualTuneApplication.class, args);
        String activePort = System.getProperty("server.port", System.getenv().getOrDefault("PORT", System.getenv().getOrDefault("SERVER_PORT", "8080")));
        log.info(">>> Virtual Tune API: http://localhost:{}", activePort);
        log.info(">>> Demo Accounts [Pass: password123]: owner_starter | admin_garage (Pro) | owner_business | tech_lead | tech_junior | sales_staff");
    }

}
