/**
 * COMPOSITION ROOT — the only module that knows every layer.
 * Builds the Firebase adapters, checks them against the domain ports and injects them into
 * the use cases. The UI receives just `useCases` (through React context).
 */
import { createFirebaseClient } from '../data/firebase/firebaseClient.js'
import { RealtimeGateway } from '../data/firebase/RealtimeGateway.js'
import {
  FirebaseCompanyRepository, FirebaseDeviceRepository, FirebaseIdentityRepository, FirebaseReportRepository,
  FirebaseSessionRepository, FirebaseUserRepository, createAssignmentRepository, createThresholdRepository,
  createWellRepository,
} from '../data/repositories/index.js'
import { FirebaseAuthService } from '../data/services/FirebaseAuthService.js'
import { systemClock, uuidGenerator } from '../data/services/system.js'
import { SpreadsheetExporter } from '../data/export/SpreadsheetExporter.js'
import * as ports from '../domain/ports.js'
import * as auth from '../domain/usecases/auth.js'
import * as companies from '../domain/usecases/companies.js'
import * as users from '../domain/usecases/users.js'
import * as wells from '../domain/usecases/wells.js'
import * as assignments from '../domain/usecases/assignments.js'
import * as sessions from '../domain/usecases/sessions.js'
import * as reports from '../domain/usecases/reports.js'
import * as thresholds from '../domain/usecases/thresholds.js'
import { GetDashboardUseCase } from '../domain/usecases/dashboard.js'

/** Wires use cases from adapters. Exported separately so tests can inject fakes. */
export function createUseCases(deps) {
  const d = {
    auth: ports.AuthServicePort.assert(deps.auth),
    identity: ports.IdentityRepositoryPort.assert(deps.identity),
    companies: ports.CompanyRepositoryPort.assert(deps.companies),
    users: ports.UserRepositoryPort.assert(deps.users),
    wells: ports.WellRepositoryPort.assert(deps.wells),
    assignments: ports.AssignmentRepositoryPort.assert(deps.assignments),
    thresholds: ports.ThresholdRepositoryPort.assert(deps.thresholds),
    sessions: ports.SessionRepositoryPort.assert(deps.sessions),
    reports: ports.ReportRepositoryPort.assert(deps.reports),
    devices: ports.DeviceRepositoryPort.assert(deps.devices),
    exporter: ports.SpreadsheetExporterPort.assert(deps.exporter),
    clock: ports.ClockPort.assert(deps.clock),
    ids: ports.IdGeneratorPort.assert(deps.ids),
  }
  const getSessionDetail = new sessions.GetSessionDetailUseCase(d)

  return Object.freeze({
    auth: Object.freeze({
      signInWithEmail: new auth.SignInWithEmailUseCase(d),
      signInWithGoogle: new auth.SignInWithGoogleUseCase(d),
      signOut: new auth.SignOutUseCase(d),
      sendPasswordReset: new auth.SendPasswordResetUseCase(d),
      changePassword: new auth.ChangePasswordUseCase(d),
      observe: new auth.ObserveAuthUseCase(d),
      resolvePrincipal: new auth.ResolvePrincipalUseCase(d),
    }),
    companies: Object.freeze({
      list: new companies.ListCompaniesUseCase(d),
      get: new companies.GetCompanyUseCase(d),
      save: new companies.SaveCompanyUseCase(d),
      setActive: new companies.SetCompanyActiveUseCase(d),
    }),
    users: Object.freeze({
      list: new users.ListUsersUseCase(d),
      create: new users.CreateUserUseCase(d),
      update: new users.UpdateUserUseCase(d),
      setActive: new users.SetUserActiveUseCase(d),
      resendInvite: new users.ResendInviteUseCase(d),
    }),
    wells: Object.freeze({
      list: new wells.ListWellsUseCase(d),
      get: new wells.GetWellUseCase(d),
      save: new wells.SaveWellUseCase(d),
      delete: new wells.DeleteWellUseCase(d),
    }),
    assignments: Object.freeze({
      list: new assignments.ListAssignmentsUseCase(d),
      set: new assignments.SetAssignmentUseCase(d),
    }),
    sessions: Object.freeze({
      list: new sessions.ListRecordingsUseCase(d),
      detail: getSessionDetail,
      export: new sessions.ExportSessionUseCase({ getSessionDetail, exporter: d.exporter }),
    }),
    reports: Object.freeze({ list: new reports.ListReportsUseCase(d) }),
    thresholds: Object.freeze({
      list: new thresholds.ListThresholdsUseCase(d),
      save: new thresholds.SaveThresholdUseCase(d),
      delete: new thresholds.DeleteThresholdUseCase(d),
    }),
    dashboard: Object.freeze({ get: new GetDashboardUseCase(d) }),
  })
}

/** Production container: real Firebase adapters. */
export function createContainer(appConfig) {
  const client = createFirebaseClient(appConfig.firebase)
  const gateway = new RealtimeGateway(client.db)
  const useCases = createUseCases({
    auth: new FirebaseAuthService({ auth: client.auth, firebaseConfig: appConfig.firebase }),
    identity: new FirebaseIdentityRepository(gateway),
    companies: new FirebaseCompanyRepository(gateway),
    users: new FirebaseUserRepository(gateway),
    wells: createWellRepository(gateway),
    assignments: createAssignmentRepository(gateway),
    thresholds: createThresholdRepository(gateway),
    sessions: new FirebaseSessionRepository(gateway),
    reports: new FirebaseReportRepository(gateway),
    devices: new FirebaseDeviceRepository(gateway),
    exporter: new SpreadsheetExporter(),
    clock: systemClock,
    ids: uuidGenerator,
  })
  return Object.freeze({ useCases, settings: { idleTimeoutMinutes: appConfig.idleTimeoutMinutes } })
}
