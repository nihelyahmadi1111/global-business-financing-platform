import fs from 'fs';
import path from 'path';
import type { DemoDatabase } from '../src/types/domain.ts';
import { createInitialSeedDatabase } from '../src/data/seedData.ts';

/**
 * Isolated Demo Persistence Adapter.
 * Replaces easily with Firebase Firestore / Cloud SQL in production:
 * implement DataStoreAdapter against Firestore collections using organization-scoped security rules.
 */
export interface DataStoreAdapter {
  getDatabase(): DemoDatabase;
  saveDatabase(next: DemoDatabase): void;
  resetToSeed(): DemoDatabase;
}

class LocalJsonDemoStore implements DataStoreAdapter {
  private dbFilePath: string;
  private cache: DemoDatabase | null = null;

  constructor(dbFilePath: string) {
    this.dbFilePath = dbFilePath;
  }

  private ensureLoaded(): DemoDatabase {
    if (this.cache) return this.cache;
    try {
      if (fs.existsSync(this.dbFilePath)) {
        const raw = fs.readFileSync(this.dbFilePath, 'utf-8');
        const parsed = JSON.parse(raw) as DemoDatabase;
        if (parsed && Array.isArray(parsed.applications) && Array.isArray(parsed.organizations)) {
          const seedFallback = createInitialSeedDatabase();
          const arrayKeys: (keyof DemoDatabase)[] = [
            'offers',
            'lenderInternalNotes',
            'contactInquiries',
            'collaboratorAuthorizations',
            'classificationRules',
            'classificationHistory',
            'financialYears',
            'strategicDiagnostics',
            'businessPlans',
            'applicationParticipations',
            'riskMethodologyProfiles',
            'riskEvaluations',
            'creditBureauReports',
            'investmentProjects',
            'expansionEnquiries',
            'guaranteeInstitutions',
            'guaranteeProgrammes',
            'guaranteeProgrammeVersions',
            'guaranteeProgrammeRules',
            'guaranteeProgrammeDocuments',
            'guaranteeProgrammeBanks',
            'guaranteeProgrammeStatusHistory',
            'insuranceProviders',
            'insuranceProducts',
            'eligibilityAssessments',
            'guaranteeApplications',
            'guaranteeApplicationDocuments',
            'guaranteeApplicationEvents',
            'bankGuaranteeReviews',
            'collaborationOpportunities',
            'documentRequirementRules',
            'advisoryCases',
            'guaranteeCertificates',
            'closingConditions',
            'jurisdictionLicenses',
            'financialPassports',
            'passportMagicLinks',
            'covenantFilings',
            'partnerClientInvites',
            'supportTickets',
            'supportDiagnosticGrants',
          ];
          for (const key of arrayKeys) {
            if (!Array.isArray(parsed[key])) {
              // @ts-expect-error key is validated array property on DemoDatabase
              parsed[key] = seedFallback[key] ?? [];
            }
          }
          if (!parsed.expansionOverrides || typeof parsed.expansionOverrides !== 'object') {
            parsed.expansionOverrides = seedFallback.expansionOverrides ?? {};
          }
          if (!parsed.expansionWeightsConfig) {
            parsed.expansionWeightsConfig = seedFallback.expansionWeightsConfig;
          }
          if (!parsed.guaranteeConfig) {
            parsed.guaranteeConfig = seedFallback.guaranteeConfig;
          }
          parsed.users = parsed.users.map((u) => ({
            status: 'active' as const,
            aiCalibrationCompletedAt: u.aiCalibrationCompletedAt === undefined ? '2026-11-01T09:00:00.000Z' : u.aiCalibrationCompletedAt,
            ...u,
          }));
          parsed.organizations = parsed.organizations.map((o) => ({
            isDemo: o.isDemo ?? true,
            planTier:
              o.planTier ??
              (o.accountType === 'business'
                ? 'free_core'
                : o.accountType === 'partner'
                ? 'partner_practice_10'
                : o.accountType === 'lender'
                ? 'institution_saas'
                : 'investor_discovery'),
            aiSpreadingCreditsRemaining: o.aiSpreadingCreditsRemaining ?? (o.accountType === 'lender' ? 25 : 0),
            ...o,
          }));
          this.cache = parsed;
          return this.cache;
        }
      }
    } catch {
      // Fallback cleanly to initial seed if snapshot is unreadable
    }
    const seeded = createInitialSeedDatabase();
    seeded.users = seeded.users.map((u) => ({
      ...u,
      aiCalibrationCompletedAt: u.aiCalibrationCompletedAt === undefined ? '2026-11-01T09:00:00.000Z' : u.aiCalibrationCompletedAt,
    }));
    seeded.organizations = seeded.organizations.map((o) => ({
      ...o,
      isDemo: o.isDemo ?? true,
      planTier:
        o.planTier ??
        (o.accountType === 'business'
          ? 'free_core'
          : o.accountType === 'partner'
          ? 'partner_practice_10'
          : o.accountType === 'lender'
          ? 'institution_saas'
          : 'investor_discovery'),
      aiSpreadingCreditsRemaining: o.aiSpreadingCreditsRemaining ?? (o.accountType === 'lender' ? 25 : 0),
    }));
    this.cache = seeded;
    this.persistToDisk(this.cache);
    return this.cache;
  }

  private persistToDisk(data: DemoDatabase): void {
    try {
      fs.writeFileSync(this.dbFilePath, JSON.stringify(data, null, 2), 'utf-8');
    } catch {
      // Ignore disk write failure in read-only environments; keep in-memory state
    }
  }

  getDatabase(): DemoDatabase {
    return this.ensureLoaded();
  }

  saveDatabase(next: DemoDatabase): void {
    this.cache = next;
    this.persistToDisk(next);
  }

  resetToSeed(): DemoDatabase {
    const fresh = createInitialSeedDatabase();
    fresh.users = fresh.users.map((u) => ({
      ...u,
      aiCalibrationCompletedAt: u.aiCalibrationCompletedAt === undefined ? '2026-11-01T09:00:00.000Z' : u.aiCalibrationCompletedAt,
    }));
    fresh.organizations = fresh.organizations.map((o) => ({
      ...o,
      isDemo: o.isDemo ?? true,
      planTier:
        o.planTier ??
        (o.accountType === 'business'
          ? 'free_core'
          : o.accountType === 'partner'
          ? 'partner_practice_10'
          : o.accountType === 'lender'
          ? 'institution_saas'
          : 'investor_discovery'),
      aiSpreadingCreditsRemaining: o.aiSpreadingCreditsRemaining ?? (o.accountType === 'lender' ? 25 : 0),
    }));
    this.cache = fresh;
    this.persistToDisk(fresh);
    return fresh;
  }
}

const snapshotPath = path.resolve(process.cwd(), '.demo-db.json');
export const demoStore: DataStoreAdapter = new LocalJsonDemoStore(snapshotPath);
