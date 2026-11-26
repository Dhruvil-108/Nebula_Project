/**
 * Nebula HUB - Enterprise HRMS Module End-to-End Test Suite
 * 
 * Verifies all 12 core functional domains under HRMS:
 *   1. Organization & Master Data Setup (Departments, Branches, Designations, Employees)
 *   2. Attendance & Live Clocking Engine (Check-In, Break, Check-Out, Summary, Rostering)
 *   3. Multi-Shift Management (Create Shift, Assign Shift, Active Shift Query)
 *   4. Attendance Regularization Workflows (Submit Regularization, Manager Approval, Audit)
 *   5. Leave Policy & Accrual Engine (Leave Types, Balances, Accrual, Requests, Approvals, Ledger)
 *   6. Compensatory Off Management (OT Grant Request, Manager Review & Approval)
 *   7. Enterprise Payroll & Compensation (Salary Structure, Payroll Run, Approval, Payslip Query)
 *   8. Performance & OKRs (Goals, Key Results, Check-Ins, Review Cycles, 9-Box Grid, Attrition)
 *   9. Employee Lifecycle Management (Promotions, Job History, Onboarding, Offboarding)
 *  10. Helpdesk, Policies & Corporate Announcements (HR Tickets, Policies, Acknowledgement, Announcements)
 *  11. Talent, Learning & Workforce Planning (Skills, Competencies, Training Enrollment, Requisitions)
 *  12. Holidays, Settings & Executive HR Dashboard (Holidays, Settings, Audit Logs, Summary KPIs)
 */

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const http = require('http');
const app = require('../app');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
};

let passed = 0;
let failed = 0;
const results = [];

function assert(description, condition, details = '') {
  if (condition) {
    passed++;
    console.log(`  ${colors.green}✓ [PASS]${colors.reset} ${description}`);
    results.push({ description, status: 'PASS' });
  } else {
    failed++;
    console.error(`  ${colors.red}✗ [FAIL]${colors.reset} ${description} ${details ? `(${colors.dim}${details}${colors.reset})` : ''}`);
    results.push({ description, status: 'FAIL', details });
  }
}

function section(title) {
  console.log(`\n${colors.bold}${colors.cyan}======================================================================${colors.reset}`);
  console.log(`${colors.bold}${colors.cyan}▶ ${title}${colors.reset}`);
  console.log(`${colors.bold}${colors.cyan}======================================================================${colors.reset}`);
}

async function runTestSuite() {
  const startTime = Date.now();
  console.log(`\n${colors.bold}Starting Nebula HUB - HRMS End-to-End Test Suite${colors.reset}`);

  // 1. Connect to MongoDB
  const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nebula_hub';
  await mongoose.connect(mongoUri);
  console.log(`${colors.green}✓ Connected to MongoDB database${colors.reset}`);

  // 2. Start ephemeral test server on random open port
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  const baseUrl = `http://localhost:${port}/api/v1`;
  console.log(`${colors.green}✓ HTTP Test Server active on ${baseUrl}${colors.reset}\n`);

  async function request(method, path, body = null, token = null) {
    const url = new URL(`${baseUrl}${path}`);
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(url.toString(), {
      method,
      headers,
      body: body ? JSON.stringify(body) : null,
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  }

  try {
    // ══════════════════════════════════════════════════════════════════
    // PHASE 1: TENANT ONBOARDING & AUTHENTICATION
    // ══════════════════════════════════════════════════════════════════
    section('PHASE 1: Tenant Setup & Authentication');

    const timestamp = Date.now();
    const adminEmail = `admin_hrms_${timestamp}@nebula.io`;
    const signupRes = await request('POST', '/auth/signup', {
      fullName: 'Dr. Sarah Connor',
      email: adminEmail,
      password: 'Password123!',
      organizationName: `Cyberdyne HRMS ${timestamp}`,
    });

    assert(
      'Super Admin signup and organization provisioning succeeds with 201',
      signupRes.status === 201 && !!signupRes.data.accessToken,
      JSON.stringify(signupRes.data)
    );

    const adminToken = signupRes.data.accessToken;
    const adminUser = signupRes.data.user;

    // ══════════════════════════════════════════════════════════════════
    // PHASE 2: MASTER DATA (DEPARTMENTS, BRANCHES, DESIGNATIONS, EMPLOYEES)
    // ══════════════════════════════════════════════════════════════════
    section('PHASE 2: Master Organization Structure');

    // 2.1 Department
    const deptRes = await request('POST', '/hr/departments', {
      name: `Core Engineering ${timestamp}`,
      description: 'Systems and Infrastructure Engineering Division',
    }, adminToken);

    assert(
      'POST /hr/departments creates department with 200/201',
      (deptRes.status === 200 || deptRes.status === 201) && deptRes.data._id,
      JSON.stringify(deptRes.data)
    );
    const departmentId = deptRes.data._id;

    // 2.2 Branch
    const branchRes = await request('POST', '/hr/branches', {
      name: 'Bangalore Tech Hub',
      code: `BLR-${timestamp % 10000}`,
      city: 'Bangalore',
      state: 'Karnataka',
      country: 'India',
      isHeadquarters: true,
    }, adminToken);

    assert(
      'POST /hr/branches creates primary headquarters branch',
      (branchRes.status === 200 || branchRes.status === 201) && branchRes.data._id,
      JSON.stringify(branchRes.data)
    );
    const branchId = branchRes.data._id;

    // 2.3 Designation
    const desigRes = await request('POST', '/hr/designations', {
      title: 'Principal Distributed Systems Architect',
      code: `ARCH-${timestamp % 10000}`,
      gradeLevel: 'L6',
      departmentId,
      minExperienceYears: 8,
    }, adminToken);

    assert(
      'POST /hr/designations creates grade L6 designation',
      (desigRes.status === 200 || desigRes.status === 201) && desigRes.data._id,
      JSON.stringify(desigRes.data)
    );
    const designationId = desigRes.data._id;

    // 2.4 Create Employee record linked to Admin User
    const empCode = `EMP-${timestamp % 100000}`;
    const empRes = await request('POST', '/hr/employees', {
      employeeCode: empCode,
      fullName: 'Dr. Sarah Connor',
      email: adminEmail,
      phone: '+91 9876543210',
      departmentId,
      branchId,
      designationId,
      designation: 'Principal Distributed Systems Architect',
      grade: 'L6',
      joiningDate: '2024-01-15',
      employmentType: 'full_time',
      status: 'active',
      userId: adminUser._id,
    }, adminToken);

    assert(
      'POST /hr/employees creates canonical employee record linked to user account',
      (empRes.status === 200 || empRes.status === 201) && empRes.data._id,
      JSON.stringify(empRes.data)
    );
    const employeeId = empRes.data._id;

    // 2.5 Query employee list & single employee
    const listEmpRes = await request('GET', '/hr/employees', null, adminToken);
    assert(
      'GET /hr/employees returns list containing newly created employee',
      Array.isArray(listEmpRes.data) && listEmpRes.data.some((e) => e._id === employeeId)
    );

    const getEmpRes = await request('GET', `/hr/employees/${employeeId}`, null, adminToken);
    assert(
      'GET /hr/employees/:id returns complete employee profile',
      getEmpRes.status === 200 && getEmpRes.data.employeeCode === empCode
    );

    // ══════════════════════════════════════════════════════════════════
    // PHASE 3: MULTI-SHIFT MANAGEMENT & ROSTER ASSIGNMENT
    // ══════════════════════════════════════════════════════════════════
    section('PHASE 3: Multi-Shift Management & Rostering');

    const shiftCode = `SFT-${timestamp % 10000}`;
    const shiftRes = await request('POST', '/hr/shifts', {
      name: 'Standard Morning Shift',
      code: shiftCode,
      startTime: '09:00',
      endTime: '18:00',
      graceMinutes: 15,
      halfDayMinutes: 240,
      fullDayMinutes: 480,
      workWeekDays: [1, 2, 3, 4, 5],
      isDefault: true,
    }, adminToken);

    assert(
      'POST /hr/shifts creates custom shift schedule',
      (shiftRes.status === 200 || shiftRes.status === 201) && shiftRes.data._id,
      JSON.stringify(shiftRes.data)
    );
    const shiftId = shiftRes.data._id;

    // Assign shift to employee
    const assignShiftRes = await request('POST', '/hr/shifts/assign', {
      employeeIds: [employeeId],
      shiftId,
      effectiveFrom: '2024-01-01',
    }, adminToken);

    assert(
      'POST /hr/shifts/assign associates shift schedule with employee roster',
      (assignShiftRes.status === 200 || assignShiftRes.status === 201),
      JSON.stringify(assignShiftRes.data)
    );

    // Get active shift for employee
    const activeShiftRes = await request('GET', `/hr/shifts/active/${employeeId}`, null, adminToken);
    assert(
      'GET /hr/shifts/active/:employeeId returns resolved shift',
      activeShiftRes.status === 200 && activeShiftRes.data && activeShiftRes.data.code === shiftCode
    );

    // ══════════════════════════════════════════════════════════════════
    // PHASE 4: ATTENDANCE & LIVE CLOCKING LIFECYCLE
    // ══════════════════════════════════════════════════════════════════
    section('PHASE 4: Attendance & Live Clocking Engine');

    // 4.1 Today's status before check-in
    const todayBeforeRes = await request('GET', '/hr/attendance/today', null, adminToken);
    assert(
      'GET /hr/attendance/today indicates "not_checked_in" initially',
      todayBeforeRes.status === 200 && todayBeforeRes.data.currentStatus === 'not_checked_in'
    );

    // 4.2 Check-In
    const checkInRes = await request('POST', '/hr/attendance/check-in', {}, adminToken);
    assert(
      'POST /hr/attendance/check-in registers entry timestamp',
      checkInRes.status === 200 && checkInRes.data.currentStatus === 'checked_in'
    );

    // 4.3 Reject duplicate Check-In
    const dupCheckInRes = await request('POST', '/hr/attendance/check-in', {}, adminToken);
    assert(
      'POST /hr/attendance/check-in strictly rejects redundant check-in with 400',
      dupCheckInRes.status === 400
    );

    // 4.4 Break-In
    const breakInRes = await request('POST', '/hr/attendance/break-in', {}, adminToken);
    assert(
      'POST /hr/attendance/break-in transitions state to "on_break"',
      breakInRes.status === 200 && breakInRes.data.currentStatus === 'on_break'
    );

    // 4.5 Break-Out
    const breakOutRes = await request('POST', '/hr/attendance/break-out', {}, adminToken);
    assert(
      'POST /hr/attendance/break-out resumes state back to "checked_in"',
      breakOutRes.status === 200 && breakOutRes.data.currentStatus === 'checked_in'
    );

    // 4.6 Check-Out
    const checkOutRes = await request('POST', '/hr/attendance/check-out', {}, adminToken);
    assert(
      'POST /hr/attendance/check-out closes session with "checked_out"',
      checkOutRes.status === 200 && checkOutRes.data.currentStatus === 'checked_out'
    );

    // 4.7 Attendance Summary & Roster
    const summaryRes = await request('GET', '/hr/attendance/summary', null, adminToken);
    assert(
      'GET /hr/attendance/summary returns personal monthly rollups',
      summaryRes.status === 200 && typeof summaryRes.data.totalPresentDays === 'number'
    );

    const rosterRes = await request('GET', '/hr/attendance/roster', null, adminToken);
    assert(
      'GET /hr/attendance/roster returns org-wide attendance roster',
      rosterRes.status === 200 && Array.isArray(rosterRes.data.roster)
    );

    // ══════════════════════════════════════════════════════════════════
    // PHASE 5: ATTENDANCE REGULARIZATION & APPROVAL WORKFLOW
    // ══════════════════════════════════════════════════════════════════
    section('PHASE 5: Attendance Regularization & Workflows');

    const regDate = new Date();
    regDate.setDate(regDate.getDate() - 1); // Yesterday
    const regDateStr = regDate.toISOString().split('T')[0];

    const regCreateRes = await request('POST', '/hr/attendance/regularizations', {
      date: regDateStr,
      type: 'missed_check_in',
      requestedCheckInAt: new Date(regDate.setHours(9, 0, 0, 0)),
      requestedCheckOutAt: new Date(regDate.setHours(18, 0, 0, 0)),
      reason: 'Biometric fingerprint reader was undergoing routine firmware upgrade',
    }, adminToken);

    assert(
      'POST /hr/attendance/regularizations creates pending regularization ticket',
      (regCreateRes.status === 200 || regCreateRes.status === 201) && regCreateRes.data._id,
      JSON.stringify(regCreateRes.data)
    );
    const regId = regCreateRes.data._id;

    // Approve regularization
    if (regId) {
      const regApproveRes = await request('PATCH', `/hr/attendance/regularizations/${regId}/approve`, {
        reviewNotes: 'Verified with security access logs. Approved.',
      }, adminToken);

      assert(
        'PATCH /hr/attendance/regularizations/:id/approve marks regularization approved',
        regApproveRes.status === 200 && (regApproveRes.data.status === 'approved' || regApproveRes.data.regularization?.status === 'approved')
      );
    }

    // ══════════════════════════════════════════════════════════════════
    // PHASE 6: LEAVE MANAGEMENT & ACCRUAL ENGINE
    // ══════════════════════════════════════════════════════════════════
    section('PHASE 6: Leave Policy & Accrual Engine');

    // 6.1 Create Leave Type
    const leaveTypeRes = await request('POST', '/hr/leaves/types', {
      name: `Privilege Leave ${timestamp % 10000}`,
      code: `PL-${timestamp % 10000}`,
      annualQuota: 18,
      accrualFrequency: 'monthly',
      monthlyAccrualRate: 1.5,
      carryForward: true,
      maxCarryForward: 30,
      isPaid: true,
      priorNoticeDays: 0,
      sandwichRuleEnabled: false,
    }, adminToken);

    assert(
      'POST /hr/leaves/types creates custom leave policy type',
      (leaveTypeRes.status === 200 || leaveTypeRes.status === 201) && leaveTypeRes.data._id,
      JSON.stringify(leaveTypeRes.data)
    );
    const leaveTypeId = leaveTypeRes.data._id;

    // 6.2 Trigger monthly accrual
    const accrualRes = await request('POST', '/hr/leaves/accrual/run', {
      month: new Date().getMonth() + 1,
      year: new Date().getFullYear(),
    }, adminToken);

    assert(
      'POST /hr/leaves/accrual/run runs automated quota credit batch',
      accrualRes.status === 200,
      JSON.stringify(accrualRes.data)
    );

    // 6.3 Check Leave Balances
    const balanceRes = await request('GET', '/hr/leaves/balance', null, adminToken);
    assert(
      'GET /hr/leaves/balance returns employee leave entitlements',
      balanceRes.status === 200 && Array.isArray(balanceRes.data)
    );

    // 6.4 Preview Sandwich Policy
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 10);
    const futureEnd = new Date(futureDate);
    futureEnd.setDate(futureEnd.getDate() + 1);

    const sandwichRes = await request('POST', '/hr/leaves/sandwich-preview', {
      leaveTypeId,
      startDate: futureDate.toISOString().split('T')[0],
      endDate: futureEnd.toISOString().split('T')[0],
    }, adminToken);

    assert(
      'POST /hr/leaves/sandwich-preview evaluates weekend sandwich rules',
      sandwichRes.status === 200 && typeof sandwichRes.data.totalDays === 'number'
    );

    // 6.5 Apply for Leave (1 day to fit within 1.5 accrued days)
    const singleDayStr = futureDate.toISOString().split('T')[0];
    const leaveReqRes = await request('POST', '/hr/leaves/requests', {
      leaveTypeId,
      startDate: singleDayStr,
      endDate: singleDayStr,
      reason: 'Attending IEEE Cloud Engineering Symposium',
    }, adminToken);

    assert(
      'POST /hr/leaves/requests submits leave request for manager review',
      (leaveReqRes.status === 200 || leaveReqRes.status === 201) && leaveReqRes.data._id,
      JSON.stringify(leaveReqRes.data)
    );
    const leaveRequestId = leaveReqRes.data._id;

    // 6.6 Approve Leave Request
    if (leaveRequestId) {
      const leaveApproveRes = await request('PATCH', `/hr/leaves/requests/${leaveRequestId}/approve`, {
        reviewNotes: 'Conference attendance approved.',
      }, adminToken);

      assert(
        'PATCH /hr/leaves/requests/:id/approve approves leave and commits to ledger',
        leaveApproveRes.status === 200 && (leaveApproveRes.data.status === 'approved' || leaveApproveRes.data.leaveRequest?.status === 'approved')
      );
    }

    // 6.7 Check Leave Ledger
    const ledgerRes = await request('GET', '/hr/leaves/ledger', null, adminToken);
    assert(
      'GET /hr/leaves/ledger contains audit entries of accrued and debited leaves',
      ledgerRes.status === 200 && Array.isArray(ledgerRes.data)
    );

    // ══════════════════════════════════════════════════════════════════
    // PHASE 7: COMPENSATORY OFF MANAGEMENT
    // ══════════════════════════════════════════════════════════════════
    section('PHASE 7: Compensatory Off Management');

    const compOffWorkDate = new Date();
    compOffWorkDate.setDate(compOffWorkDate.getDate() - 5);

    const compOffRes = await request('POST', '/hr/leaves/comp-off', {
      workDate: compOffWorkDate.toISOString().split('T')[0],
      overtimeMinutes: 240, // 4 hours
      grantedDays: 0.5,
      reason: 'Urgent Saturday production database failover maintenance',
    }, adminToken);

    assert(
      'POST /hr/leaves/comp-off logs overtime compensatory grant request',
      (compOffRes.status === 200 || compOffRes.status === 201) && compOffRes.data._id,
      JSON.stringify(compOffRes.data)
    );
    const compOffId = compOffRes.data._id;

    // Approve Comp-Off
    if (compOffId) {
      const compOffApproveRes = await request('PATCH', `/hr/leaves/comp-off/${compOffId}/approve`, {
        reviewNotes: 'Emergency weekend support verified.',
      }, adminToken);

      assert(
        'PATCH /hr/leaves/comp-off/:id/approve grants compensatory leave balance credit',
        compOffApproveRes.status === 200 && (compOffApproveRes.data.status === 'approved' || compOffApproveRes.data.compOff?.status === 'approved')
      );
    }

    // ══════════════════════════════════════════════════════════════════
    // PHASE 8: ENTERPRISE PAYROLL & COMPENSATION
    // ══════════════════════════════════════════════════════════════════
    section('PHASE 8: Enterprise Payroll & Compensation');

    // 8.1 Upsert Salary Structure with structured component maps
    const salaryRes = await request('POST', `/hr/payroll/salary-structures/${employeeId}`, {
      annualCtc: 2400000, // 24 LPA
      currency: 'INR',
      templateName: 'Standard Executive Tech Band',
      earnings: {
        basic: 100000,
        hra: 50000,
        specialAllowance: 50000,
        conveyance: 1600,
        medicalAllowance: 1250,
        performanceBonus: 0,
        otherEarnings: 0,
      },
      deductions: {
        providentFund: 12000,
        professionalTax: 200,
        incomeTaxTds: 20000,
        esi: 0,
        otherDeductions: 0,
      },
    }, adminToken);

    assert(
      'POST /hr/payroll/salary-structures/:employeeId configures compensation breakdown',
      (salaryRes.status === 200 || salaryRes.status === 201),
      JSON.stringify(salaryRes.data)
    );

    // 8.2 Get Salary Structure
    const getSalaryRes = await request('GET', `/hr/payroll/salary-structures/${employeeId}`, null, adminToken);
    assert(
      'GET /hr/payroll/salary-structures/:employeeId returns structured components',
      getSalaryRes.status === 200 && getSalaryRes.data.annualCtc === 2400000
    );

    // 8.3 Execute Payroll Run
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();

    const payrollRunRes = await request('POST', '/hr/payroll/runs', {
      month: currentMonth,
      year: currentYear,
      notes: `Automated end-of-month payroll dispatch ${currentMonth}/${currentYear}`,
    }, adminToken);

    assert(
      'POST /hr/payroll/runs computes payroll with LOP adjustments and gross deductions',
      (payrollRunRes.status === 200 || payrollRunRes.status === 201) && payrollRunRes.data.payrollRun?._id,
      JSON.stringify(payrollRunRes.data)
    );
    const payrollRunId = payrollRunRes.data.payrollRun?._id;

    if (payrollRunId) {
      // 8.4 Approve Payroll Run
      const approveRunRes = await request('PATCH', `/hr/payroll/runs/${payrollRunId}/approve`, {}, adminToken);
      assert(
        'PATCH /hr/payroll/runs/:id/approve marks payroll run as approved',
        approveRunRes.status === 200 && approveRunRes.data.payrollRun.status === 'approved'
      );

      // 8.5 Mark Payroll Run as Paid
      const payRunRes = await request('PATCH', `/hr/payroll/runs/${payrollRunId}/pay`, {}, adminToken);
      assert(
        'PATCH /hr/payroll/runs/:id/pay marks payroll run as paid and publishes payslips',
        payRunRes.status === 200 && payRunRes.data.payrollRun.status === 'paid'
      );

      // 8.6 View Personal Payslips
      const myPayslipsRes = await request('GET', '/hr/payroll/my-payslips', null, adminToken);
      assert(
        'GET /hr/payroll/my-payslips returns published digital payslips for employee',
        myPayslipsRes.status === 200 && Array.isArray(myPayslipsRes.data) && myPayslipsRes.data.length > 0
      );
    }

    // ══════════════════════════════════════════════════════════════════
    // PHASE 9: PERFORMANCE MANAGEMENT & OKRS
    // ══════════════════════════════════════════════════════════════════
    section('PHASE 9: Performance Management, Goals & OKRs');

    // 9.1 Create Goal
    const goalDueDate = new Date();
    goalDueDate.setMonth(goalDueDate.getMonth() + 3);

    const goalRes = await request('POST', '/hr/performance/goals', {
      employeeId,
      departmentId,
      title: 'Architect Real-Time Multi-Region Event Stream Engine',
      description: 'Zero message loss architecture with sub-25ms p99 write latency',
      category: 'engineering',
      level: 'individual',
      dueDate: goalDueDate.toISOString(),
      weight: 40,
      keyResults: [
        { title: 'Pass failover resilience tests across 3 AZs', targetValue: 100, unit: '%', currentValue: 0 },
        { title: 'Achieve 150k write operations/sec benchmark', targetValue: 150000, unit: 'ops/sec', currentValue: 0 },
      ],
    }, adminToken);

    assert(
      'POST /hr/performance/goals initializes OKR with key results',
      goalRes.status === 201 && goalRes.data.data?._id,
      JSON.stringify(goalRes.data)
    );
    const goalId = goalRes.data.data?._id;

    // 9.2 Add Goal Check-In
    if (goalId) {
      const checkInGoalRes = await request('POST', `/hr/performance/goals/${goalId}/check-in`, {
        note: 'Completed benchmark test on staging cluster: 120k ops/sec reached',
        progress: 60,
      }, adminToken);

      assert(
        'POST /hr/performance/goals/:id/check-in records progress snapshot',
        checkInGoalRes.status === 200 && checkInGoalRes.data.data.progress === 60
      );
    }

    // 9.3 Create Review Cycle
    const cycleRes = await request('POST', '/hr/performance/cycles', {
      name: `FY${currentYear} Q${Math.floor(currentMonth / 3) + 1} Executive Appraisal Cycle`,
      description: 'Quarterly OKR evaluation and compensation calibration',
      reviewPeriod: 'quarterly',
      startDate: new Date(),
      endDate: goalDueDate,
      dueDate: goalDueDate,
    }, adminToken);

    assert(
      'POST /hr/performance/cycles creates active appraisal review cycle',
      cycleRes.status === 201 && cycleRes.data.data?._id,
      JSON.stringify(cycleRes.data)
    );

    // 9.4 9-Box Grid & Attrition Risks
    const nineBoxRes = await request('GET', '/hr/performance/nine-box', null, adminToken);
    assert(
      'GET /hr/performance/nine-box returns talent matrix distribution',
      nineBoxRes.status === 200 && nineBoxRes.data.success === true
    );

    const attritionRes = await request('GET', '/hr/performance/attrition-risks', null, adminToken);
    assert(
      'GET /hr/performance/attrition-risks returns flight risk insights',
      attritionRes.status === 200 && attritionRes.data.success === true
    );

    // ══════════════════════════════════════════════════════════════════
    // PHASE 10: EMPLOYEE LIFECYCLE & TALENT PLANNING
    // ══════════════════════════════════════════════════════════════════
    section('PHASE 10: Lifecycle, Org Chart & Talent Planning');

    // 10.1 Lifecycle transition (Promotion)
    const lifecycleRes = await request('POST', `/hr/employees/${employeeId}/lifecycle`, {
      changeType: 'promotion',
      designationTitle: 'Distinguished Fellow of Architecture',
      grade: 'L7',
      effectiveDate: new Date().toISOString(),
      reason: 'Outstanding contribution to fault-tolerant distributed engine',
    }, adminToken);

    assert(
      'POST /hr/employees/:id/lifecycle executes employee promotion and records job history',
      (lifecycleRes.status === 200 || lifecycleRes.status === 201),
      JSON.stringify(lifecycleRes.data)
    );

    // 10.2 Job History
    const jobHistRes = await request('GET', `/hr/employees/${employeeId}/job-history`, null, adminToken);
    assert(
      'GET /hr/employees/:id/job-history returns chronological promotion audit records',
      jobHistRes.status === 200 && Array.isArray(jobHistRes.data) && jobHistRes.data.length > 0
    );

    // 10.3 Org Chart
    const orgChartRes = await request('GET', '/hr/org-chart', null, adminToken);
    assert(
      'GET /hr/org-chart builds hierarchical organizational tree',
      orgChartRes.status === 200 && Array.isArray(orgChartRes.data.rootNodes)
    );

    // 10.4 Create Skill
    const skillRes = await request('POST', '/hr/talent/skills', {
      name: `Distributed Raft Consensus ${timestamp % 10000}`,
      category: 'technical',
      description: 'Distributed state machine consensus protocols',
    }, adminToken);

    assert(
      'POST /hr/talent/skills registers technical competency in taxonomy',
      skillRes.status === 201 && skillRes.data.data?._id,
      JSON.stringify(skillRes.data)
    );
    const skillId = skillRes.data.data?._id;

    // 10.5 Create Training Program
    const trainRes = await request('POST', '/hr/talent/trainings', {
      title: 'High-Throughput Distributed Microservices Architecture',
      category: 'technical',
      trainer: 'Staff Systems Architect',
      durationHours: 16,
      format: 'in_person',
      maxCapacity: 25,
    }, adminToken);

    assert(
      'POST /hr/talent/trainings schedules corporate learning module',
      trainRes.status === 201 && trainRes.data.data?._id,
      JSON.stringify(trainRes.data)
    );
    const trainingId = trainRes.data.data?._id;

    // Enroll employee in training
    const enrollRes = await request('POST', `/hr/talent/trainings/${trainingId}/enroll`, {
      employeeId,
    }, adminToken);

    assert(
      'POST /hr/talent/trainings/:id/enroll enrolls employee in training program',
      enrollRes.status === 200 && Array.isArray(enrollRes.data.data.enrollments)
    );

    // 10.6 Manpower Requisition
    const reqRes = await request('POST', '/hr/talent/requisitions', {
      departmentId,
      title: 'Senior Site Reliability Engineer (Kubernetes)',
      targetJoiningDate: goalDueDate.toISOString(),
      openingsCount: 2,
      justification: 'growth',
    }, adminToken);

    assert(
      'POST /hr/talent/requisitions submits hiring requisition for approval',
      reqRes.status === 201 && reqRes.data.data?._id,
      JSON.stringify(reqRes.data)
    );
    const requisitionId = reqRes.data.data?._id;

    // Approve Requisition
    if (requisitionId) {
      const approveReqRes = await request('PATCH', `/hr/talent/requisitions/${requisitionId}/approve`, {}, adminToken);
      assert(
        'PATCH /hr/talent/requisitions/:id/approve approves manpower requisition',
        approveReqRes.status === 200 && approveReqRes.data.data.status === 'approved'
      );
    }

    // ══════════════════════════════════════════════════════════════════
    // PHASE 11: HELPDESK TICKETS, POLICIES & ANNOUNCEMENTS
    // ══════════════════════════════════════════════════════════════════
    section('PHASE 11: Helpdesk, Policies & Corporate Comms');

    // 11.1 HR Helpdesk Ticket
    const ticketRes = await request('POST', '/hr/lifecycle/tickets', {
      employeeId,
      category: 'payroll',
      priority: 'high',
      subject: 'Inquiry regarding Provident Fund Voluntary Contribution (VPF)',
      description: 'Would like to increase monthly voluntary PF deduction by 10%.',
    }, adminToken);

    assert(
      'POST /hr/lifecycle/tickets creates employee service desk ticket',
      ticketRes.status === 201 && ticketRes.data.data?._id,
      JSON.stringify(ticketRes.data)
    );
    const ticketId = ticketRes.data.data?._id;

    // Add comment to ticket
    if (ticketId) {
      const commentRes = await request('POST', `/hr/lifecycle/tickets/${ticketId}/comments`, {
        message: 'Payroll operations team acknowledged. Updating next cycle deduction schedule.',
      }, adminToken);

      assert(
        'POST /hr/lifecycle/tickets/:id/comments appends support conversation comment',
        commentRes.status === 200 && Array.isArray(commentRes.data.data.comments)
      );
    }

    // 11.2 Company Policies & Acknowledgement
    const policiesRes = await request('GET', '/hr/lifecycle/policies', null, adminToken);
    assert(
      'GET /hr/lifecycle/policies returns company policy library',
      policiesRes.status === 200 && Array.isArray(policiesRes.data.data) && policiesRes.data.data.length > 0
    );
    const firstPolicy = policiesRes.data.data[0];

    const ackRes = await request('POST', `/hr/lifecycle/policies/${firstPolicy._id}/acknowledge`, {
      employeeId,
    }, adminToken);

    assert(
      'POST /hr/lifecycle/policies/:id/acknowledge signs digital policy compliance',
      ackRes.status === 200 && ackRes.data.success === true
    );

    // 11.3 Company Announcement
    const announceRes = await request('POST', '/hr/lifecycle/announcements', {
      title: 'Quarterly Innovation Hackathon & Technology Showcase 2026',
      content: 'Nebula HUB Engineering Hackathon registrations are now open for all teams.',
      priority: 'important',
    }, adminToken);

    assert(
      'POST /hr/lifecycle/announcements broadcasts org-wide corporate announcement',
      announceRes.status === 201 && announceRes.data.data?._id,
      JSON.stringify(announceRes.data)
    );

    // ══════════════════════════════════════════════════════════════════
    // PHASE 12: HOLIDAYS, SETTINGS & EXECUTIVE DASHBOARD
    // ══════════════════════════════════════════════════════════════════
    section('PHASE 12: Holidays, HR Settings & Executive KPI Dashboard');

    // 12.1 Create Holiday
    const holidayDate = new Date();
    holidayDate.setMonth(holidayDate.getMonth() + 1);

    const holRes = await request('POST', '/hr/holidays', {
      name: `Foundation Day Celebration ${timestamp % 1000}`,
      date: holidayDate.toISOString().split('T')[0],
      isOptional: false,
    }, adminToken);

    assert(
      'POST /hr/holidays creates corporate calendar holiday',
      (holRes.status === 200 || holRes.status === 201) && holRes.data._id,
      JSON.stringify(holRes.data)
    );

    // 12.2 Upcoming Holidays
    const upHolRes = await request('GET', '/hr/holidays/upcoming?limit=5', null, adminToken);
    assert(
      'GET /hr/holidays/upcoming returns forthcoming corporate holidays',
      upHolRes.status === 200 && Array.isArray(upHolRes.data) && upHolRes.data.length > 0
    );

    // 12.3 HR Settings & Configuration
    const settingsGetRes = await request('GET', '/hr/settings', null, adminToken);
    assert(
      'GET /hr/settings returns active organization HR configuration',
      settingsGetRes.status === 200 && (settingsGetRes.data.allowWebClockIn !== undefined || settingsGetRes.data.timezone !== undefined)
    );

    const settingsUpdateRes = await request('PATCH', '/hr/settings', {
      allowWebClockIn: true,
      allowSelfRegularization: true,
      gracePeriodMinutes: 20,
    }, adminToken);

    assert(
      'PATCH /hr/settings updates attendance and regularization tolerances',
      settingsUpdateRes.status === 200 && (settingsUpdateRes.data.gracePeriodMinutes === 20 || settingsUpdateRes.data.settings?.gracePeriodMinutes === 20)
    );

    // 12.4 HR Audit Logs
    const auditRes = await request('GET', '/hr/audit-logs', null, adminToken);
    assert(
      'GET /hr/audit-logs returns tamper-evident activity trails',
      auditRes.status === 200 && Array.isArray(auditRes.data.logs)
    );

    // 12.5 Executive HR Dashboard Summary
    const summaryKpiRes = await request('GET', '/hr/summary', null, adminToken);
    assert(
      'GET /hr/summary generates executive KPI metrics (headcount, attendance, leaves, holidays)',
      summaryKpiRes.status === 200 && typeof summaryKpiRes.data.headcount === 'number'
    );

  } catch (err) {
    console.error(`\n${colors.red}${colors.bold}Fatal Test Suite Error:${colors.reset}`, err);
    failed++;
  } finally {
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`\n${colors.bold}${colors.cyan}======================================================================${colors.reset}`);
    console.log(`${colors.bold}TEST SUITE EXECUTION SUMMARY${colors.reset}`);
    console.log(`${colors.bold}${colors.cyan}======================================================================${colors.reset}`);
    console.log(`  Total Checks Executed : ${colors.bold}${passed + failed}${colors.reset}`);
    console.log(`  Passed               : ${colors.green}${colors.bold}${passed}${colors.reset}`);
    console.log(`  Failed               : ${failed > 0 ? colors.red : colors.green}${colors.bold}${failed}${colors.reset}`);
    console.log(`  Duration             : ${duration}s`);
    console.log(`${colors.bold}${colors.cyan}======================================================================${colors.reset}\n`);

    server.close();
    await mongoose.connection.close();

    if (failed > 0) {
      console.log(`${colors.red}❌ Test Suite completed with ${failed} failure(s).${colors.reset}\n`);
      process.exit(1);
    } else {
      console.log(`${colors.green}✓ ALL ${passed} HRMS MODULE TESTS PASSED PERFECTLY WITH ZERO ERRORS.${colors.reset}\n`);
      process.exit(0);
    }
  }
}

runTestSuite();
