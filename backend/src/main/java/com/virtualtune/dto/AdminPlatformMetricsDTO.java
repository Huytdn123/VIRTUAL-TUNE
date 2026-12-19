package com.virtualtune.dto;

import java.util.List;

public class AdminPlatformMetricsDTO {
    private long totalGarages;
    private long activeGarages;
    private long trialGarages;
    private long expiringSoonGarages;
    private long expiredGarages;
    private long lockedGarages;

    private long estimatedMonthlyRevenueVnd;
    private long estimatedAnnualRevenueVnd;
    private double trialConversionRate;

    private long totalPlans;
    private long totalCars;
    private long carsReadyFor3d;
    private long totalParts;
    private long partsWith3dModel;
    private long totalUsers;
    private long totalBuilds;
    private long totalQuotations;
    private long totalWorkOrders;

    private List<PlanBreakdownItem> planBreakdown;
    private List<AdminGarageDTO> expiringGarages;

    public static class PlanBreakdownItem {
        private String planCode;
        private String planName;
        private Long monthlyPriceVnd;
        private long activeCount;
        private long trialCount;
        private long mrrContributionVnd;

        public PlanBreakdownItem() {}

        public PlanBreakdownItem(String planCode, String planName, Long monthlyPriceVnd,
                                 long activeCount, long trialCount, long mrrContributionVnd) {
            this.planCode = planCode;
            this.planName = planName;
            this.monthlyPriceVnd = monthlyPriceVnd;
            this.activeCount = activeCount;
            this.trialCount = trialCount;
            this.mrrContributionVnd = mrrContributionVnd;
        }

        public String getPlanCode() { return planCode; }
        public void setPlanCode(String planCode) { this.planCode = planCode; }

        public String getPlanName() { return planName; }
        public void setPlanName(String planName) { this.planName = planName; }

        public Long getMonthlyPriceVnd() { return monthlyPriceVnd; }
        public void setMonthlyPriceVnd(Long monthlyPriceVnd) { this.monthlyPriceVnd = monthlyPriceVnd; }

        public long getActiveCount() { return activeCount; }
        public void setActiveCount(long activeCount) { this.activeCount = activeCount; }

        public long getTrialCount() { return trialCount; }
        public void setTrialCount(long trialCount) { this.trialCount = trialCount; }

        public long getMrrContributionVnd() { return mrrContributionVnd; }
        public void setMrrContributionVnd(long mrrContributionVnd) { this.mrrContributionVnd = mrrContributionVnd; }
    }

    public long getTotalGarages() { return totalGarages; }
    public void setTotalGarages(long totalGarages) { this.totalGarages = totalGarages; }

    public long getActiveGarages() { return activeGarages; }
    public void setActiveGarages(long activeGarages) { this.activeGarages = activeGarages; }

    public long getTrialGarages() { return trialGarages; }
    public void setTrialGarages(long trialGarages) { this.trialGarages = trialGarages; }

    public long getExpiringSoonGarages() { return expiringSoonGarages; }
    public void setExpiringSoonGarages(long expiringSoonGarages) { this.expiringSoonGarages = expiringSoonGarages; }

    public long getExpiredGarages() { return expiredGarages; }
    public void setExpiredGarages(long expiredGarages) { this.expiredGarages = expiredGarages; }

    public long getLockedGarages() { return lockedGarages; }
    public void setLockedGarages(long lockedGarages) { this.lockedGarages = lockedGarages; }

    public long getEstimatedMonthlyRevenueVnd() { return estimatedMonthlyRevenueVnd; }
    public void setEstimatedMonthlyRevenueVnd(long estimatedMonthlyRevenueVnd) { this.estimatedMonthlyRevenueVnd = estimatedMonthlyRevenueVnd; }

    public long getEstimatedAnnualRevenueVnd() { return estimatedAnnualRevenueVnd; }
    public void setEstimatedAnnualRevenueVnd(long estimatedAnnualRevenueVnd) { this.estimatedAnnualRevenueVnd = estimatedAnnualRevenueVnd; }

    public double getTrialConversionRate() { return trialConversionRate; }
    public void setTrialConversionRate(double trialConversionRate) { this.trialConversionRate = trialConversionRate; }

    public long getTotalPlans() { return totalPlans; }
    public void setTotalPlans(long totalPlans) { this.totalPlans = totalPlans; }

    public long getTotalCars() { return totalCars; }
    public void setTotalCars(long totalCars) { this.totalCars = totalCars; }

    public long getCarsReadyFor3d() { return carsReadyFor3d; }
    public void setCarsReadyFor3d(long carsReadyFor3d) { this.carsReadyFor3d = carsReadyFor3d; }

    public long getTotalParts() { return totalParts; }
    public void setTotalParts(long totalParts) { this.totalParts = totalParts; }

    public long getPartsWith3dModel() { return partsWith3dModel; }
    public void setPartsWith3dModel(long partsWith3dModel) { this.partsWith3dModel = partsWith3dModel; }

    public long getTotalUsers() { return totalUsers; }
    public void setTotalUsers(long totalUsers) { this.totalUsers = totalUsers; }

    public long getTotalBuilds() { return totalBuilds; }
    public void setTotalBuilds(long totalBuilds) { this.totalBuilds = totalBuilds; }

    public long getTotalQuotations() { return totalQuotations; }
    public void setTotalQuotations(long totalQuotations) { this.totalQuotations = totalQuotations; }

    public long getTotalWorkOrders() { return totalWorkOrders; }
    public void setTotalWorkOrders(long totalWorkOrders) { this.totalWorkOrders = totalWorkOrders; }

    public List<PlanBreakdownItem> getPlanBreakdown() { return planBreakdown; }
    public void setPlanBreakdown(List<PlanBreakdownItem> planBreakdown) { this.planBreakdown = planBreakdown; }

    public List<AdminGarageDTO> getExpiringGarages() { return expiringGarages; }
    public void setExpiringGarages(List<AdminGarageDTO> expiringGarages) { this.expiringGarages = expiringGarages; }
}

