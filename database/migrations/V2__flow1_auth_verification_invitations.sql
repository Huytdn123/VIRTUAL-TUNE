-- =========================================================================
-- VIRTUAL TUNE - SQL SERVER MIGRATION V2 (Flow 1: Auth, Verification, Staff)
-- Compatible with Microsoft SQL Server 2022 & H2 (MODE=MSSQLServer)
-- =========================================================================

-- 1. Update Garages: allow empty/null address at registration (moved to onboarding)
ALTER TABLE dbo.garages ALTER COLUMN address NVARCHAR(255) NULL;
IF COL_LENGTH('dbo.garages', 'display_name') IS NULL
    ALTER TABLE dbo.garages ADD display_name NVARCHAR(150) NULL;
IF COL_LENGTH('dbo.garages', 'logo_url') IS NULL
    ALTER TABLE dbo.garages ADD logo_url NVARCHAR(500) NULL;
IF COL_LENGTH('dbo.garages', 'primary_color') IS NULL
    ALTER TABLE dbo.garages ADD primary_color VARCHAR(20) DEFAULT '#0213B2';
IF COL_LENGTH('dbo.garages', 'referral_code') IS NULL
    ALTER TABLE dbo.garages ADD referral_code VARCHAR(30) NULL;
GO

-- 2. Update Users: email verification, work group, JWT session revocation & lockout
IF COL_LENGTH('dbo.users', 'work_group') IS NULL
    ALTER TABLE dbo.users ADD work_group VARCHAR(30) NULL;
IF COL_LENGTH('dbo.users', 'email_verified_at') IS NULL
    ALTER TABLE dbo.users ADD email_verified_at DATETIME2 NULL;
IF COL_LENGTH('dbo.users', 'token_version') IS NULL
    ALTER TABLE dbo.users ADD token_version INT NOT NULL DEFAULT 0;
IF COL_LENGTH('dbo.users', 'failed_login_attempts') IS NULL
    ALTER TABLE dbo.users ADD failed_login_attempts INT NOT NULL DEFAULT 0;
IF COL_LENGTH('dbo.users', 'locked_until') IS NULL
    ALTER TABLE dbo.users ADD locked_until DATETIME2 NULL;
GO

-- 3. Allow nullable customer_id on Quotations and WorkOrders (end customers have no User account)
ALTER TABLE dbo.quotations ALTER COLUMN customer_id BIGINT NULL;
ALTER TABLE dbo.work_orders ALTER COLUMN customer_id BIGINT NULL;
GO

-- 4. Plans & Subscriptions (if not already present)
IF OBJECT_ID('dbo.plans', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.plans (
        plan_id              INT           IDENTITY(1,1) PRIMARY KEY,
        code                 VARCHAR(30)   UNIQUE NOT NULL,
        name                 NVARCHAR(100) NOT NULL,
        price_monthly_vnd    BIGINT        NOT NULL,
        price_annual_vnd     BIGINT        NOT NULL,
        max_users            INT           NULL,
        max_bays             INT           NULL,
        max_builds           INT           NULL,
        crm_level            VARCHAR(20)   NOT NULL DEFAULT 'BASIC',
        white_label_logo     BIT           NOT NULL DEFAULT 1,
        white_label_color    BIT           NOT NULL DEFAULT 0,
        hide_platform_brand  BIT           NOT NULL DEFAULT 0,
        export_image         BIT           NOT NULL DEFAULT 1,
        export_video_360     BIT           NOT NULL DEFAULT 0,
        active               BIT           NOT NULL DEFAULT 1,
        created_at           DATETIME2     DEFAULT SYSUTCDATETIME()
    );
END
GO

IF OBJECT_ID('dbo.subscriptions', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.subscriptions (
        subscription_id BIGINT      IDENTITY(1,1) PRIMARY KEY,
        garage_id       INT         NOT NULL,
        plan_id         INT         NOT NULL,
        billing_cycle   VARCHAR(20) NOT NULL DEFAULT 'MONTHLY',
        status          VARCHAR(20) NOT NULL DEFAULT 'TRIAL',
        start_date      DATETIME2   NOT NULL,
        end_date        DATETIME2   NOT NULL,
        created_at      DATETIME2   DEFAULT SYSUTCDATETIME(),
        updated_at      DATETIME2   DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_subscriptions_garages FOREIGN KEY (garage_id) REFERENCES dbo.garages(garage_id),
        CONSTRAINT FK_subscriptions_plans   FOREIGN KEY (plan_id)   REFERENCES dbo.plans(plan_id)
    );
END
GO

-- 5. PasswordResetTokens (SHA-256 hashed, 30 min, single use)
IF OBJECT_ID('dbo.PasswordResetTokens', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.PasswordResetTokens (
        token_id   BIGINT       IDENTITY(1,1) PRIMARY KEY,
        user_id    BIGINT       NOT NULL,
        token_hash VARCHAR(128) UNIQUE NOT NULL,
        expires_at DATETIME2    NOT NULL,
        used       BIT          NOT NULL DEFAULT 0,
        used_at    DATETIME2    NULL,
        created_at DATETIME2    NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_pwdreset_users FOREIGN KEY (user_id) REFERENCES dbo.users(user_id) ON DELETE CASCADE
    );
END
GO

-- 6. EmailVerificationTokens (SHA-256 hashed, 24 hours, single use)
IF OBJECT_ID('dbo.EmailVerificationTokens', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.EmailVerificationTokens (
        token_id   BIGINT       IDENTITY(1,1) PRIMARY KEY,
        user_id    BIGINT       NOT NULL,
        token_hash VARCHAR(128) UNIQUE NOT NULL,
        expires_at DATETIME2    NOT NULL,
        used       BIT          NOT NULL DEFAULT 0,
        used_at    DATETIME2    NULL,
        created_at DATETIME2    NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_emailverify_users FOREIGN KEY (user_id) REFERENCES dbo.users(user_id) ON DELETE CASCADE
    );
END
GO

-- 7. Invitations (Staff invite by email, SHA-256 hashed, 7 days, single use)
IF OBJECT_ID('dbo.Invitations', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Invitations (
        invitation_id      BIGINT        IDENTITY(1,1) PRIMARY KEY,
        garage_id          INT           NOT NULL,
        user_id            BIGINT        NULL,
        invited_by_user_id BIGINT        NULL,
        email              VARCHAR(100)  NOT NULL,
        full_name          NVARCHAR(100) NOT NULL,
        role_code          VARCHAR(30)   NOT NULL,
        work_group         VARCHAR(30)   NOT NULL,
        token_hash         VARCHAR(128)  UNIQUE NOT NULL,
        status             VARCHAR(20)   NOT NULL DEFAULT 'PENDING',
        expires_at         DATETIME2     NOT NULL,
        accepted_at        DATETIME2     NULL,
        cancelled_at       DATETIME2     NULL,
        created_at         DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_invitations_garages   FOREIGN KEY (garage_id)          REFERENCES dbo.garages(garage_id),
        CONSTRAINT FK_invitations_users     FOREIGN KEY (user_id)            REFERENCES dbo.users(user_id),
        CONSTRAINT FK_invitations_invitedby FOREIGN KEY (invited_by_user_id) REFERENCES dbo.users(user_id)
    );
END
GO

-- 8. Leads (CRM leads with per-garage isolation and staff assignment for handover AUTH-08)
IF OBJECT_ID('dbo.Leads', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Leads (
        lead_id           BIGINT        IDENTITY(1,1) PRIMARY KEY,
        garage_id         INT           NOT NULL,
        assigned_staff_id BIGINT        NULL,
        customer_name     NVARCHAR(100) NOT NULL,
        customer_phone    VARCHAR(30)   NULL,
        vehicle_model     NVARCHAR(100) NULL,
        status            VARCHAR(30)   NOT NULL DEFAULT 'NEW',
        notes             NVARCHAR(MAX) NULL,
        created_at        DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
        updated_at        DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_leads_garages FOREIGN KEY (garage_id)         REFERENCES dbo.garages(garage_id),
        CONSTRAINT FK_leads_staff   FOREIGN KEY (assigned_staff_id) REFERENCES dbo.users(user_id)
    );
END
GO
