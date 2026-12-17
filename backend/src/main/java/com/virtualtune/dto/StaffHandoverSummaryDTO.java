package com.virtualtune.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class StaffHandoverSummaryDTO {
    private Long userId;
    private String fullName;
    private long openLeadsCount;
    private long openWorkOrdersCount;
    private boolean hasRelatedData;
    private List<RecipientOption> eligibleRecipients = new ArrayList<>();

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RecipientOption {
        private Long id;
        private String fullName;
        private String role;
        private String workGroup;
    }
}
