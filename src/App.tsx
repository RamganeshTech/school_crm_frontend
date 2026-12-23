import { lazy, Suspense } from 'react';
import { Route, BrowserRouter as Router, Routes } from 'react-router-dom';
import { ToastContainer } from './shared/ui/ToastContext';
import { useAuthCheck } from './hooks/useAuthCheck';
import { ACADEMIC_ACCESS, AUTH_CHECK_ROLES, AUTH_ROLE_WITHOUT_DRIVER, FINANCE_ACCESS, HIGHER_OFFICIALS, MANAGEMENT_ONLY, ONLY_DRIVER, STAFF_ALL, SUPER_ADMIN_ONLY } from './constants/constants';
import { SocketProvider } from './lib/SocketContext';
import { DashboardHomeRedirect } from './pages/Dashboard/DashboardRedirect';
const DownloadSection = lazy(() => import('./pages/download_app/DownloadSection'));
import StudentModuleGuard from './shared/components/StudentModuleGuard';
// import AiFleetReport from './pages/transport_pages/aiFleetReport_pages/AiFleetReport';
// import GeofenceCandidatesPage from './pages/transport_pages/geoFenceCandidate_pages/GeofenceCandidates';
// import MonthlyUsageMain from './pages/monthlyUsage_pages/MonthlyUsageMain';
// import MonthlyUsageSchool from './pages/monthlyUsage_pages/MonthlyUsage';


const AiFleetReport = lazy(() => import('./pages/transport_pages/aiFleetReport_pages/AiFleetReport'));
const GeofenceCandidatesPage = lazy(() => import('./pages/transport_pages/geoFenceCandidate_pages/GeofenceCandidates'));
const MonthlyUsageMain = lazy(() => import('./pages/monthlyUsage_pages/MonthlyUsageMain'));
const MonthlyUsageSchool = lazy(() => import('./pages/monthlyUsage_pages/MonthlyUsage'));

// import DriverSubstitute from './pages/transport_pages/driver_substitute_pages/DriverSubstitute';
// import GeoFence from './pages/transport_pages/geoFence_pages/GeoFence';
// import AllBusLive from './pages/transport_pages/allBusLive_pages/AllBusLive';
// import TransportDetection from './pages/transport_pages/transportDetection_pages/TransportDetection';
// import FleetIntelligence from './pages/transport_pages/fleetInterlligence_pages/FleetIntelligence';
// import TransportDetectionRule from './pages/transport_pages/transportDetectionRule_pages/TransportDetectionRule';
// import Classification from './pages/transport_pages/classification_pages/Classification';


const DriverSubstitute = lazy(() => import('./pages/transport_pages/driver_substitute_pages/DriverSubstitute'));
const GeoFence = lazy(() => import('./pages/transport_pages/geoFence_pages/GeoFence'));
const AllBusLive = lazy(() => import('./pages/transport_pages/allBusLive_pages/AllBusLive'));
const TransportThresholdDetection = lazy(() => import('./pages/transport_pages/transportDetection_pages/TransportThresholdDetection'));
const FleetIntelligence = lazy(() => import('./pages/transport_pages/fleetInterlligence_pages/FleetIntelligence'));
const TransportDetectionRule = lazy(() => import('./pages/transport_pages/transportDetectionRule_pages/TransportDetectionRule'));
const Classification = lazy(() => import('./pages/transport_pages/classification_pages/Classification'));

const BusTrackerMain = lazy(() => import('./pages/transport_pages/busTracker_pages/BusTrackerMain'));
const BusTrackerParent = lazy(() => import('./pages/transport_pages/busTracker_pages/BusTrackerParent'));
const TermsAndConditions = lazy(() => import('./pages/confidentials/termsAndConditons/TermsAndConditions'));
const NotificationMain = lazy(() => import('./pages/notification/NotficationMain'));
const PremisesSingle = lazy(() => import('./pages/eb_pages/premises_pages/PremisesSingle'));
const PremiseMain = lazy(() => import('./pages/eb_pages/premises_pages/PremiseMain'));
const EbLogMain = lazy(() => import('./pages/eb_pages/EbLogMain'));
const EbDashboardMain = lazy(() => import('./pages/eb_pages/dashboards/EbDashboardMain'));
const TariffMain = lazy(() => import('./pages/eb_pages/tariff_pages/TariffMain'));
const TransportationDashboardMain = lazy(() => import('./pages/transport_pages/dashboard/TransportationDashboardMain'));
const DriverMain = lazy(() => import('./pages/transport_pages/driver_pages/DriverMain'));
const DriverSingle = lazy(() => import('./pages/transport_pages/driver_pages/DriverSingle'));
const BusMain = lazy(() => import('./pages/transport_pages/bus_pages/BusMain'));
const BusSingle = lazy(() => import('./pages/transport_pages/bus_pages/BusSingle'));
const DailyTripLogMain = lazy(() => import('./pages/transport_pages/DailyTripLog_Pages/DailyTripLogMain'));
const FuelLogMain = lazy(() => import('./pages/transport_pages/fuelLog_pages/FuelLogMain'));
const BusRouteMain = lazy(() => import('./pages/transport_pages/BusRoute_Pages/BusRouteMain'));
const BusRouteSingle = lazy(() => import('./pages/transport_pages/BusRoute_Pages/BusRouteSingle'));


const ParentListMain = lazy(() => import('./pages/parent/ParentListMain'));
const AcademicCalendar = lazy(() => import('./pages/academic_calendar/AcademicCalendar'));
const UserSingle = lazy(() => import('./pages/userList/UserSingle'));
const AdmissionFormMain = lazy(() => import('./pages/school/Admission_Pages/AdmissionFormMain'));
const AdmissionFormSingle = lazy(() => import('./pages/school/Admission_Pages/AdmissionSingle'));
const FeeCollectionMain = lazy(() => import('./pages/fee_collection_pages/FeeCollectionMain'));
const FeeCollectionSingle = lazy(() => import('./pages/fee_collection_pages/FeeCollectionSingle'));
const FeeStructureConfig = lazy(() => import('./pages/feeStructure_config/FeeStructureConfig'));
const AttendanceAnalyticsDashboard = lazy(() => import('./pages/attendance/AttendanceAnalyticsDashboard'));
const AttendanceSchoolWideYearlyAnalytics = lazy(() => import('./pages/attendance/components/AttendaceSchoolWideYearlyAnalytics'));
const AttendanceClassSpecificYearlyAnalytics = lazy(() => import('./pages/attendance/components/AttendanceClassSpecificYearlyAnalytics'));


const UserProfile = lazy(() => import('./pages/profile/UserProfile'));
const DashboardChildrens = lazy(() => import('./pages/Dashboard/DashboardChildrens'));
const ClassConfiguration = lazy(() => import('./pages/class/ClassConfiguration'));
const SectionConfiguration = lazy(() => import('./pages/section/SectionConfiguration'));
const SchoolListMain = lazy(() => import('./pages/school/SchoolListMain'));
const SchoolConfiguration = lazy(() => import('./pages/school/SchoolConfiguration'));
const Login = lazy(() => import('./pages/auth/Login'));
const PrivacyPolicy = lazy(() => import('./pages/confidentials/PrivacyPolicy'));
const AccountDeletion = lazy(() => import('./pages/confidentials/AccountDeletion/AccountDeletion'));
const NotFound = lazy(() => import('./pages/Not Found/NotFound'));
const StudentMain = lazy(() => import('./pages/student_pages/StudentMain_Pages/StudentMain'));
const AttendanceMain = lazy(() => import('./pages/attendance/AttendanceMain'));
const StudentRecordMain = lazy(() => import('./pages/student_pages/StudentRecord_Pages/StudentRecordMain'));
const StudentRecordSingle = lazy(() => import('./pages/student_pages/StudentRecord_Pages/StudentRecordSingle'));
const FeeTransactionMain = lazy(() => import('./pages/feeTransaction/FeeTransactionMain'));
const StudentSingle = lazy(() => import('./pages/student_pages/StudentMain_Pages/StudentSingle'));
const TeacherAssignmentMain = lazy(() => import('./pages/teacherAssignment/TeacherAssignmentMain'));
const TeacherAssignmentSingle = lazy(() => import('./pages/teacherAssignment/TeacherAssignmentSingle'));
const TimeTableMain = lazy(() => import('./pages/timetable/TimeTableMain'));
const ExpenseMain = lazy(() => import('./pages/expense/ExpenseMain'));
const ExpenseSingle = lazy(() => import('./pages/expense/ExpenseSingle'));
const HomeworkMain = lazy(() => import('./pages/homework/HomeWorkMain'));
const HomeworkSubmissionMain = lazy(() => import('./pages/homework/HomeworkSubmissionMain'));
const FinanceLedgerMain = lazy(() => import('./pages/finance/FinanceLedgerMain'));
const DeleteArchiveMain = lazy(() => import('./pages/deleteArchieve/DeleteArchiveMain'));
const AuditMain = lazy(() => import('./pages/audit/AuditMain'));
const AnnouncementMain = lazy(() => import('./pages/annoucement/AnnouncementMain'));
const AnnouncementConfig = lazy(() => import('./pages/annoucement/AnnouncementConfig'));
const ClubMain = lazy(() => import('./pages/clubs/clubs_main/ClubMain'));
const ClubSingle = lazy(() => import('./pages/clubs/clubs_main/ClubSingle'));
const FeeStructureMain = lazy(() => import('./pages/feeStructure/FeeStructureMain'));
const FeeStructureSingle = lazy(() => import('./pages/feeStructure/FeeStructureSingle'));
const ProtectedRoute = lazy(() => import('./shared/components/ProtectedRoute'));
const ParentProfileSelection = lazy(() => import('./pages/parentPages/parentProfileSelection/ParentProfileSelection'));
const AttendanceSingleStudent = lazy(() => import('./pages/attendance/AttendanceSingleStudent'));
const MarkReportMain = lazy(() => import('./pages/markReports/MarkReportMain'));
const MarkReportConfig = lazy(() => import('./pages/markReports/MarkReportConfig'));
const AnnouncementParentMain = lazy(() => import('./pages/annoucement/AnnouncementParentMain'));
const FinanceDashboardMain = lazy(() => import('./pages/reports/FinanceDashboardMain'));
const MarkReportConfigMain = lazy(() => import('./pages/markReports/markReportConfig/MarkReportConfigMain'));
const Home = lazy(() => import('./pages/landing_page/Home'));
const UserListMain = lazy(() => import('./pages/userList/UserListMain'));
const PendingTaskListMain = lazy(() => import('./pages/pendingTask/PendingTaskListMain'));
const SubscriptionMain = lazy(() => import('./pages/subscripiton/SubscriptionMain'));
const ForgotPasswordMain = lazy(() => import('./pages/auth/ForgotPasswordMain'));
const ResetPasswordMain = lazy(() => import('./pages/auth/ResetPasswordMain'));
const StudentProfileUpdateMain = lazy(() => import('./pages/student_pages/StudentMain_Pages/StudentProfileUpdateMain'));
const ClubQuizMain = lazy(() => import('./pages/clubs/clubs_quiz/ClubQuizMain'));
const ClubQuizAttempt = lazy(() => import('./pages/clubs/clubs_quiz/ClubQuizAttempt'));




// interface ErrorBoundaryProps {
//   children: React.ReactNode;
// }
// interface ErrorBoundaryState {
//   hasError: boolean;
// }
// class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
//   constructor(props: ErrorBoundaryProps) {
//     super(props);
//     this.state = { hasError: false };
//   }

//   static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
//     console.log(error)
//     return { hasError: true };
//   }

//   componentDidCatch(error: Error, info: React.ErrorInfo) {
//     console.error("Error boundary caught an error:", error, info);
//   }

//   render() {
//     if (this.state.hasError) {
//       return <h1>Something went wrong from error boudary.</h1>;
//     }
//     return this.props.children;
//   }
// }


function App() {

  const { isLoading } = useAuthCheck();

  // Show a clean loading screen while verifying the session
  if (isLoading) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <i className="fas fa-circle-notch fa-spin text-primary text-3xl"></i>
          <p className="text-muted text-sm font-medium tracking-wide">
            Verifying Session...
          </p>
        </div>
      </div>
    );
  }



  const PARENT_ROLE = AUTH_CHECK_ROLES
  // const PARENT_ROLE = AUTH_ROLE_WITHOUT_DRIVER

  return (
    <>
      <Router>
        <SocketProvider>
          <Suspense fallback={
            <section className='w-full h-full flex items-center justify-center'>
              <div className="flex justify-center items-center py-8">
                <i className="fas fa-circle-notch fa-spin text-primary text-4xl"></i>
              </div>
            </section>
          }>
            {/* <ErrorBoundary> */}
            {/* <ToastProvider> */}
            <Routes >
              {/* <Route index element={<LoginSelection />} /> */}

              <Route index path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/forgot-password" element={<ForgotPasswordMain />} />
              <Route path="/reset-password/:id/:token" element={<ResetPasswordMain />} />

              <Route path="/profile" element={<UserProfile />} />






              <Route path='/dashboard' element={<DashboardChildrens />}>
                <Route index element={<DashboardHomeRedirect />} />
                <Route path="notifications" element={<NotificationMain />} />

                <Route path="dashboard-main" element={<ProtectedRoute allowedRoles={STAFF_ALL} ><FinanceDashboardMain /></ProtectedRoute>} />
                <Route path="academic-calendar" element={
                  <ProtectedRoute allowedRoles={AUTH_ROLE_WITHOUT_DRIVER} >
                    <AcademicCalendar />
                  </ProtectedRoute>} />

                <Route path="download-app-section" element={
                  <ProtectedRoute allowedRoles={STAFF_ALL} >
                    <DownloadSection />
                  </ProtectedRoute>} />



                <Route element={<ProtectedRoute allowedRoles={PARENT_ROLE} />}>
                  {/* <Route path="profile-selection" element={<ParentProfileSelection />} > */}

                  {/* before student selection */}
                  <Route path="profile-selection" element={<ParentProfileSelection />} />

                  <Route path="profile" element={<UserProfile />} />
                  <Route path="student/main-profile/:id" element={<StudentSingle />} >
                    <Route path="fee-transaction" element={<FeeTransactionMain />} />
                    <Route path="pending-update" element={<StudentProfileUpdateMain />} />

                  </Route>
                  <Route path="student/record-profile/:studentId" element={<StudentRecordSingle />} />

                  {/* <Route path="student/attendance/:studentId" element={<AttendanceSingleStudent />} />
                  <Route path="student/homework-submission" element={<HomeworkSubmissionMain />} />
                  <Route path="student/timetable" element={<TimeTableMain />} />
                  <Route path="student/announcement" element={<AnnouncementParentMain />} /> */}

                  <Route path="student/homework-submission" element={
                    <StudentModuleGuard moduleKey="homework"><HomeworkSubmissionMain /></StudentModuleGuard>
                  } />
                  <Route path="student/timetable" element={
                    <StudentModuleGuard moduleKey="timetable"><TimeTableMain /></StudentModuleGuard>
                  } />
                  <Route path="student/announcement" element={
                    <StudentModuleGuard moduleKey="announcement"><AnnouncementParentMain /></StudentModuleGuard>
                  } />
                  <Route path="student/attendance/:studentId" element={
                    <StudentModuleGuard moduleKey="attendance"><AttendanceSingleStudent /></StudentModuleGuard>
                    // <AttendanceSingleStudent />
                  } />

                  <Route path="student/bus-tracker" element={<BusTrackerParent />} />
                  <Route path="student/pending-task" element={<PendingTaskListMain />} />
                  <Route path="student/notifications" element={<NotificationMain />} />

                  {/* <Route path="student/club" element={<ClubMain />} > */}
                  <Route path="student/club" element={
                    <StudentModuleGuard moduleKey="club"><ClubMain /></StudentModuleGuard>
                  }>
                    <Route path="single/:id" element={<ClubSingle />} >
                      <Route path="quiz/:videoId" element={<ClubQuizMain />} >
                        <Route path="attempt/:quizId" element={<ClubQuizAttempt />} />
                      </Route>
                    </Route>
                  </Route>

                  <Route path="student/markreport/:id" element={
                    // <MarkReportConfig />
                    <StudentModuleGuard moduleKey="marks"><MarkReportConfig /></StudentModuleGuard>
                  } />


                  {/* </Route> */}
                </Route>



                {/* ========================================== */}
                {/* STAFF: GLOBAL ACCESS (All Staff Roles)     */}
                {/* ========================================== */}
                <Route element={<ProtectedRoute allowedRoles={STAFF_ALL} />}>
                  <Route path="profile" element={<UserProfile />} />


                  <Route path="student-record" element={<StudentRecordMain />} >
                    <Route path="single/:studentId" element={<StudentRecordSingle />} >
                      <Route path="fee-transaction" element={<FeeTransactionMain />} />
                    </Route>
                  </Route>
                </Route>



                {/* ========================================== */}
                {/* STAFF: SUPER ADMIN ONLY                    */}
                {/* ========================================== */}


                <Route element={<ProtectedRoute allowedRoles={SUPER_ADMIN_ONLY} />}>

                  <Route path="school-list" element={<SchoolListMain />} />
                  <Route path="usage" element={<MonthlyUsageMain />} >
                    <Route path="single" element={<MonthlyUsageSchool />} />
                  </Route>

                </Route>


                {/* <Route element={<ProtectedRoute allowedRoles={ADMIN_CORREPONDENT} />}>
                  <Route path="user-list" element={<UserListMain />} >
                    <Route path="single/:userId" element={<UserSingle />} />
                  </Route>

                  <Route path="parent-list" element={<ParentListMain />} />
                  
                </Route> */}





                {/* ========================================== */}
                {/* STAFF: FINANCE & MANAGEMENT                */}
                {/* ========================================== */}
                <Route element={<ProtectedRoute allowedRoles={FINANCE_ACCESS} />}>


                  <Route path="expense" element={<ExpenseMain />}>
                    <Route path="single/:id" element={<ExpenseSingle />} />
                  </Route>

                  <Route path="finance" element={<FinanceLedgerMain />} />
                  <Route path="fee-structure" element={<FeeStructureMain />}>
                    <Route path="single/:classId" element={<FeeStructureSingle />} />
                  </Route>
                  <Route path="fee-configuration" element={<FeeStructureConfig />} />



                  <Route path="fee-collection" element={<FeeCollectionMain />} >
                    <Route path="single/:studentId" element={<FeeCollectionSingle />} />
                  </Route>

                  <Route path="premises" element={<PremiseMain />} >
                    <Route path="single/:id" element={<PremisesSingle />} />
                  </Route>

                  <Route path="eb-dashboard" element={<EbDashboardMain />} />
                  <Route path="eb-log" element={<EbLogMain />} />
                  <Route path="tariff" element={<TariffMain />} />

                </Route>


                <Route element={<ProtectedRoute allowedRoles={[...FINANCE_ACCESS, "teacher"]} />} >
                  <Route path="class" element={<ClassConfiguration />} />
                  <Route path="section" element={<SectionConfiguration />} />
                  <Route path="school" element={<SchoolConfiguration />} />

                  <Route path="club" element={<ClubMain />}>
                    <Route path="single/:id" element={<ClubSingle />} >
                      <Route path="quiz/:videoId" element={<ClubQuizMain />} >
                        <Route path="attempt/:quizId" element={<ClubQuizAttempt />} />
                      </Route>
                    </Route>
                  </Route>

                  <Route path="student" element={<StudentMain />} >
                    <Route path="profile/:id" element={<StudentSingle />} >
                      <Route path="pending-update" element={<StudentProfileUpdateMain />} />
                    </Route>
                  </Route>

                </Route>


                <Route element={<ProtectedRoute allowedRoles={HIGHER_OFFICIALS} />}>
                  <Route path="subscription" element={<SubscriptionMain />} />
                </Route>



                {/* ========================================== */}
                {/* STAFF: ACADEMIC & MANAGEMENT               */}
                {/* ========================================== */}

                <Route element={<ProtectedRoute allowedRoles={ACADEMIC_ACCESS} />}>
                  <Route path="attendance" element={<AttendanceMain />} />
                  <Route path="attendance-report" element={<AttendanceAnalyticsDashboard />} />
                  <Route path="attendance-year" element={<AttendanceSchoolWideYearlyAnalytics />} />
                  <Route path="attendance-class" element={<AttendanceClassSpecificYearlyAnalytics />} />
                  <Route path="homework" element={<HomeworkMain />} />
                  <Route path="homework-submission" element={<HomeworkSubmissionMain />} />

                  <Route path="timetable" element={<TimeTableMain />} />


                  <Route path="teacher-assignment" element={<TeacherAssignmentMain />}>
                    <Route path="single/:id" element={<TeacherAssignmentSingle />} />
                  </Route>

                  <Route path="markreport-config" element={<MarkReportConfigMain />} />
                  <Route path="markreport" element={<MarkReportMain />} >
                    <Route path="single/:id" element={<MarkReportConfig />} />
                    <Route path="create" element={<MarkReportConfig />} />
                  </Route>

                  <Route path="announcement" element={<AnnouncementMain />}>
                    <Route path="single/:id" element={<AnnouncementConfig />} />
                    <Route path="create" element={<AnnouncementConfig />} />
                  </Route>
                </Route>



                {/* ========================================== */}
                {/* STAFF: MANAGEMENT OPERATIONS               */}
                {/* ========================================== */}
                <Route element={<ProtectedRoute allowedRoles={MANAGEMENT_ONLY} />}>
                  <Route path="school" element={<SchoolConfiguration />} /> {/* Current school settings */}
                  <Route path="admission-form" element={<AdmissionFormMain />} >
                    <Route path="single/:id" element={<AdmissionFormSingle isAdmin={true} />} />


                  </Route> {/* Current school settings */}

                  <Route path="audit" element={<AuditMain />} />
                  <Route path="delete-archive" element={<DeleteArchiveMain />} />

                  {/* 
                  <Route path="announcement" element={<AnnouncementMain />}>
                    <Route path="single/:id" element={<AnnouncementConfig />} />
                    <Route path="create" element={<AnnouncementConfig />} />
                  </Route> */}

                  <Route path="driver" element={<DriverMain />}>
                    <Route path="single/:id" element={<DriverSingle />} />
                  </Route>

                  <Route path="bus" element={<BusMain />}>
                    <Route path="single/:id" element={<BusSingle />} />
                  </Route>

                  <Route path="transportaion-analytics" element={<TransportationDashboardMain />} />

                  <Route path="dailytriplog" element={<DailyTripLogMain />} />
                  <Route path="fuellog" element={<FuelLogMain />} />
                  <Route path="routes" element={<BusRouteMain />} >
                    <Route path="single/:routeId" element={<BusRouteSingle />} />
                  </Route>
                  <Route path="driver-substitution" element={<DriverSubstitute />} />
                  <Route path="geofence" element={<GeoFence />} />
                  <Route path="geofence-candidate" element={<GeofenceCandidatesPage />} />
                  <Route path="all-bus-live" element={<AllBusLive />} />
                  <Route path="detection-threshold-rules" element={<TransportThresholdDetection />} />
                  <Route path="fleet-intelligence" element={<FleetIntelligence />} />
                  <Route path="detection-rules" element={<TransportDetectionRule />} />
                  <Route path="transport-classfication" element={<Classification />} />
                  <Route path="ai-report" element={<AiFleetReport />} />


                  <Route path="user-list" element={<UserListMain />} >
                    <Route path="single/:userId" element={<UserSingle />} />
                  </Route>

                  <Route path="parent-list" element={<ParentListMain />} />


                </Route>


                <Route element={<ProtectedRoute allowedRoles={ONLY_DRIVER} />}>

                  <Route path="profile" element={<UserProfile />} />


                  <Route path="driver" element={<DriverMain />}>
                    <Route path="single/:id" element={<DriverSingle />} />
                  </Route>

                  <Route path="bus" element={<BusMain />}>
                    <Route path="single/:id" element={<BusSingle />} />
                  </Route>

                  <Route path="transportaion-analytics" element={<TransportationDashboardMain />} />

                  <Route path="dailytriplog" element={<DailyTripLogMain />} />
                  <Route path="fuellog" element={<FuelLogMain />} />
                  <Route path="routes" element={<BusRouteMain />} >
                    <Route path="single/:routeId" element={<BusRouteSingle />} />
                  </Route>
                  <Route path="bus-tracker" element={<BusTrackerMain />} />
                </Route>





              </Route>

              {/* </Route> */}


              {/* <Route path='/accountantlogin' element={<AdminLogin />} />
              <Route path='/adminlogin' element={<AdminLogin />} />


              <Route path='/accountant' element={<ProtectedRoute userType="accountant" element={<Accountant />} />}>
                <Route index element={<ProtectedRoute userType="accountant" element={<AddDetail />} />} />
                <Route path="singlestudentprofile/:id" element={<ProtectedRoute userType="accountant" element={<SingleStudentProfile />} />} />
                <Route path="reports" element={<ProtectedRoute userType="accountant" element={<Reports />} />} />
              </Route>

              <Route path='/admin' element={<ProtectedRoute userType="admin" element={<AdminHome />} />} >
                <Route index element={<ProtectedRoute userType="admin" element={<AdminStudent />} />} />
                <Route path="singlestudentprofile/:id" element={<ProtectedRoute userType="admin" element={<SingleStudentProfile />} />} />
                <Route path="notification" element={<ProtectedRoute userType="admin" element={<AdminNotification />} />} />
                <Route path="Accountantlogincredentials" element={<ProtectedRoute userType="admin" element={<AccountantLoginCreation />} />} />
                <Route path="deletedcredentials" element={<ProtectedRoute userType="admin" element={<DeletedCredential />} />} />
                <Route path="reports" element={<ProtectedRoute userType="admin" element={<Reports />} />} />
                <Route path="viewpermissionlist" element={<ProtectedRoute userType="admin" element={<AccountantPermission />} />} />
              </Route>
 */}


              <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
              <Route path='/privacy-policy' element={<PrivacyPolicy />} />
              <Route path='/account-deletion' element={<AccountDeletion />} />
              <Route path='/public/apply/admission-form/single/:id' element={<AdmissionFormSingle isAdmin={false} />} />
              <Route path='*' element={<NotFound />} />

            </Routes>

            <ToastContainer />

            {/* </ToastProvider> */}
            {/* </ErrorBoundary> */}
          </Suspense >
        </SocketProvider>
      </Router >
    </>
  )
}


export default App 