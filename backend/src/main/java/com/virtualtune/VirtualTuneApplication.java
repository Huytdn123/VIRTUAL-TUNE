package com.virtualtune;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class VirtualTuneApplication {

    private static final Logger log = LoggerFactory.getLogger(VirtualTuneApplication.class);

    public static void main(String[] args) {
        System.setProperty("spring.classformat.ignore", "true");
        SpringApplication.run(VirtualTuneApplication.class, args);
        String activePort = System.getProperty("server.port", System.getenv().getOrDefault("PORT", System.getenv().getOrDefault("SERVER_PORT", "8080")));
        log.info(">>> Virtual Tune API: http://localhost:{}", activePort);
        log.info(">>> Test Accounts [Pass: password123]: admin_garage | tech_lead | tech_junior | customer_vip");
    }

}
