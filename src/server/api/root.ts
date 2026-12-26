import { createCallerFactory, createTRPCRouter } from "@/server/api/trpc";

import { eventsRouter } from "./routers/events";
import { coursesRouter } from "./routers/courses";
import { registrationsRouter } from "./routers/registrations";
import { lateRegistrationLinksRouter } from "./routers/late-registration-links";
import { courseMailRouter } from "./routers/course-mail";
import { invoicesRouter } from "./routers/invoices";
import { insuranceBillingRouter } from "./routers/insurance-billing";
import { membershipBillingRouter } from "./routers/membership-billing";
import { postsRouter } from "./routers/posts";
import { ensemblesRouter } from "./routers/ensembles";
import { auswahlchoereRouter } from "./routers/auswahlchoere";
import { bezirkeRouter } from "./routers/bezirke";
import { mediaRouter } from "./routers/media";
import { materialsRouter } from "./routers/materials";
import { locationsRouter, newsletterRouter } from "./routers/utils";
import { organizationRouter } from "./routers/organization";
import { usersRouter } from "./routers/users";
import { searchRouter } from "./routers/search";
import { savedParticipantsRouter } from "./routers/saved-participants";
import { homepageRouter } from "./routers/homepage";
import { statsRouter } from "./routers/stats";
import { permissionsRouter } from "./routers/permissions";
import { auditRouter } from "./routers/audit";
import { notificationsRouter } from "./routers/notifications";
import { contactRouter } from "./routers/contact";
import { noteSetsRouter } from "./routers/note-sets";
import { gamesRouter } from "./routers/games";
import { gameProfilesRouter } from "./routers/game-profiles";
import { gameLeaguesRouter } from "./routers/game-leagues";
import { gameChoirRouter } from "./routers/game-choir";
import { gameEndlessRouter } from "./routers/game-endless";
import { gameModerationRouter } from "./routers/game-moderation";
import { customFieldTemplatesRouter } from "./routers/custom-field-templates";
import { maintenanceRouter } from "./routers/maintenance";
import { oauthConnectionsRouter } from "./routers/oauth-connections";
import { reviewChangesRouter } from "./routers/review-changes";
import { deletionRequestsRouter } from "./routers/deletion-requests";

export const appRouter = createTRPCRouter({
  maintenance: maintenanceRouter,
  users: usersRouter,
  events: eventsRouter,
  courses: coursesRouter,
  registrations: registrationsRouter,
  lateRegistrationLinks: lateRegistrationLinksRouter,
  courseMail: courseMailRouter,
  invoices: invoicesRouter,
  insuranceBilling: insuranceBillingRouter,
  membershipBilling: membershipBillingRouter,
  posts: postsRouter,
  ensembles: ensemblesRouter,
  auswahlchoere: auswahlchoereRouter,
  bezirke: bezirkeRouter,
  media: mediaRouter,
  organization: organizationRouter,
  materials: materialsRouter,
  locations: locationsRouter,
  newsletter: newsletterRouter,
  search: searchRouter,
  savedParticipants: savedParticipantsRouter,
  homepage: homepageRouter,
  stats: statsRouter,
  permissions: permissionsRouter,
  audit: auditRouter,
  notifications: notificationsRouter,
  contact: contactRouter,
  noteSets: noteSetsRouter,
  games: gamesRouter,
  gameProfiles: gameProfilesRouter,
  gameLeagues: gameLeaguesRouter,
  gameEndless: gameEndlessRouter,
  gameChoir: gameChoirRouter,
  gameModeration: gameModerationRouter,
  customFieldTemplates: customFieldTemplatesRouter,
  oauthConnections: oauthConnectionsRouter,
  reviewChanges: reviewChangesRouter,
  deletionRequests: deletionRequestsRouter,
});

export type AppRouter = typeof appRouter;

export const createCaller = createCallerFactory(appRouter);
