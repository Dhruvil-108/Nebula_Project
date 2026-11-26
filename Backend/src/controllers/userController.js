const Organization = require('../models/Organization');
const User = require('../models/User');
const Employee = require('../models/Employee');
const ProfilePhoto = require('../models/ProfilePhoto');
const AttendanceRecord = require('../models/AttendanceRecord');
const LeaveRequest = require('../models/LeaveRequest');
const LeaveBalance = require('../models/LeaveBalance');
const { ROLES } = require('../config/roles');
const { hashPassword } = require('../utils/password');
const { createAuditLog } = require('../utils/audit');
const { getDayMidnightUtc } = require('../utils/attendanceUtils');

// Roles permitted to be created by HR
const HR_ALLOWED_ROLES = [ROLES.EMPLOYEE, ROLES.INTERN, ROLES.RECRUITER];

// Roles permitted to be created by Super Admin & Admin
const ADMIN_ALLOWED_ROLES = [
  ROLES.ADMIN,
  ROLES.MANAGER,
  ROLES.HR,
  ROLES.RECRUITER,
  ROLES.SALES,
  ROLES.FINANCE,
  ROLES.INVENTORY_MANAGER,
  ROLES.EMPLOYEE,
  ROLES.INTERN,
];

// ─────────────────────────────────────────────────────────
// GET /api/v1/users/me
// ─────────────────────────────────────────────────────────

/**
 * Returns the current authenticated user and their organization.
 * req.user is set by the requireAuth middleware.
 */
const getMe = async (req, res) => {
  try {
    const org = await Organization.findById(req.user.organizationId).lean();

    if (!org) {
      return res.status(404).json({ error: 'Organization not found.' });
    }

    return res.status(200).json({
      user: {
        id: req.user._id.toString(),
        fullName: req.user.fullName,
        email: req.user.email,
        role: req.user.role,
      },
      organization: {
        id: org._id.toString(),
        name: org.name,
        primaryFocus: org.primaryFocus,
      },
    });
  } catch (err) {
    console.error('[getMe] Error:', err);
    return res.status(500).json({ error: 'Failed to load user profile.' });
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/v1/users/me/profile
// ─────────────────────────────────────────────────────────

/**
 * Returns a rich profile for the current authenticated user:
 * personal info, attendance stats, leave info, and role-specific data.
 */
const getMyProfile = async (req, res) => {
  try {
    const userId = req.user._id;
    const orgId = req.organizationId;

    const org = await Organization.findById(orgId).select('name timezone shiftStartTime industry companySize').lean();
    const timezone = org?.timezone || 'Asia/Kolkata';

    const now = new Date();
    const currentYear = now.getUTCFullYear();
    const currentMonth = now.getUTCMonth();

    const monthStartUtc = new Date(Date.UTC(currentYear, currentMonth, 1));
    const monthEndUtc = new Date(Date.UTC(currentYear, currentMonth + 1, 0, 23, 59, 59));

    // Month attendance
    const monthRecords = await AttendanceRecord.find({
      organizationId: orgId,
      employeeId: userId,
      date: { $gte: monthStartUtc, $lte: monthEndUtc },
    }).lean();

    const daysPresent = monthRecords.filter((r) => r.checkInAt != null).length;
    const totalWorkedMinutes = monthRecords.reduce((acc, r) => acc + (r.totalWorkedMinutes || 0), 0);
    const workedHoursThisMonth = Number((totalWorkedMinutes / 60).toFixed(1));
    const lateArrivalsThisMonth = monthRecords.filter((r) => r.isLate).length;

    // All-time attendance count
    const allTimePresent = await AttendanceRecord.countDocuments({
      organizationId: orgId,
      employeeId: userId,
      checkInAt: { $ne: null },
    });

    // Leave balances for current year
    const leaveBalances = await LeaveBalance.find({
      organizationId: orgId,
      employeeId: userId,
      year: currentYear,
    }).populate('leaveTypeId', 'name').lean();

    const totalRemainingLeaves = leaveBalances.reduce((acc, b) => acc + (b.remainingDays || 0), 0);
    const totalUsedLeaves = leaveBalances.reduce((acc, b) => acc + (b.usedDays || 0), 0);

    // Pending + recent leave requests
    const pendingLeaves = await LeaveRequest.find({
      organizationId: orgId,
      employeeId: userId,
      status: 'pending',
    }).populate('leaveTypeId', 'name').sort({ createdAt: -1 }).limit(5).lean();

    const recentLeaves = await LeaveRequest.find({
      organizationId: orgId,
      employeeId: userId,
    }).populate('leaveTypeId', 'name').sort({ createdAt: -1 }).limit(5).lean();

    // Today's status
    const todayMidnight = getDayMidnightUtc(now, timezone);
    const todayRecord = await AttendanceRecord.findOne({
      organizationId: orgId,
      employeeId: userId,
      date: todayMidnight,
    }).lean();

    let todayStatus = 'not_checked_in';
    if (todayRecord) {
      if (todayRecord.checkOutAt) todayStatus = 'checked_out';
      else if (todayRecord.breaks?.some((b) => b.breakOutAt === null)) todayStatus = 'on_break';
      else if (todayRecord.checkInAt) todayStatus = 'checked_in';
    }

    // ── Linked Employee Record for HRMS Sub Module ──
    let employee = await Employee.findOne({
      organizationId: orgId,
      $or: [{ userId: req.user._id }, { email: req.user.email.toLowerCase() }],
    }).lean();

    if (employee && !employee.userId) {
      await Employee.updateOne({ _id: employee._id }, { $set: { userId: req.user._id } });
      employee.userId = req.user._id;
    }

    return res.status(200).json({
      user: {
        id: req.user._id.toString(),
        fullName: req.user.fullName,
        email: req.user.email,
        role: req.user.role,
        status: req.user.status,
        joinedAt: req.user.createdAt,
        lastLoginAt: req.user.lastLoginAt,
        photoUrl: (await ProfilePhoto.findOne({ userId: req.user._id }).select('dataUrl').lean())?.dataUrl || null,
      },
      organization: {
        id: orgId.toString(),
        name: org?.name || 'My Organization',
        timezone: org?.timezone || 'Asia/Kolkata',
        shiftStartTime: org?.shiftStartTime || '09:30',
        industry: org?.industry || null,
        companySize: org?.companySize || null,
      },
      attendance: {
        todayStatus,
        todayCheckIn: todayRecord?.checkInAt || null,
        todayCheckOut: todayRecord?.checkOutAt || null,
        todayWorkedMinutes: todayRecord?.totalWorkedMinutes || 0,
        todayIsLate: todayRecord?.isLate || false,
        daysPresent,
        workedHoursThisMonth,
        lateArrivalsThisMonth,
        allTimeDaysPresent: allTimePresent,
      },
      leaves: {
        totalRemainingLeaves,
        totalUsedLeaves,
        pendingCount: pendingLeaves.length,
        balances: leaveBalances.map((b) => ({
          type: b.leaveTypeId?.name || 'Leave',
          remaining: b.remainingDays || 0,
          used: b.usedDays || 0,
          total: b.totalDays || 0,
        })),
        recentRequests: recentLeaves.map((l) => ({
          id: l._id.toString(),
          type: l.leaveTypeId?.name || 'Leave',
          startDate: l.startDate,
          endDate: l.endDate,
          days: l.days,
          status: l.status,
          reason: l.reason,
          createdAt: l.createdAt,
        })),
      },
      employee: employee
        ? {
            id: employee._id.toString(),
            employeeCode: employee.employeeCode,
            fullName: employee.fullName,
            email: employee.email,
            phone: employee.phone || '',
            designation: employee.designation || '',
            departmentId: employee.departmentId || null,
            branchId: employee.branchId || null,
            personalInfo: {
              dob: employee.personalInfo?.dob || employee.personalInfo?.dateOfBirth || null,
              dateOfBirth: employee.personalInfo?.dateOfBirth || employee.personalInfo?.dob || null,
              gender: employee.personalInfo?.gender || '',
              maritalStatus: employee.personalInfo?.maritalStatus || '',
              bloodGroup: employee.personalInfo?.bloodGroup || '',
              currentAddress: employee.personalInfo?.currentAddress || employee.personalInfo?.address || '',
              permanentAddress: employee.personalInfo?.permanentAddress || '',
              nationality: employee.personalInfo?.nationality || 'Indian',
            },
            statutoryIds: {
              pan: employee.statutoryIds?.pan || employee.statutoryIds?.taxId || '',
              taxId: employee.statutoryIds?.taxId || employee.statutoryIds?.pan || '',
              aadhaar: employee.statutoryIds?.aadhaar || employee.statutoryIds?.nationalId || '',
              nationalId: employee.statutoryIds?.nationalId || employee.statutoryIds?.aadhaar || '',
              uan: employee.statutoryIds?.uan || '',
              passportNumber: employee.statutoryIds?.passportNumber || '',
              passportExpiry: employee.statutoryIds?.passportExpiry || null,
              drivingLicense: employee.statutoryIds?.drivingLicense || '',
            },
            bankDetails: employee.bankDetails || {},
            emergencyContacts: employee.emergencyContacts || [],
            education: employee.education || [],
            workHistory: employee.workHistory || [],
          }
        : null,
    });
  } catch (err) {
    console.error('[getMyProfile] Error:', err);
    return res.status(500).json({ error: 'Failed to load profile data.' });
  }
};

/**
 * PATCH /api/v1/users/me/profile
 * Updates personal and/or organization profile details.
 */
const updateMyProfile = async (req, res) => {
  try {
    const userId = req.user._id;
    const orgId = req.organizationId;
    const {
      user: userUpdates,
      organization: orgUpdates,
      employee: employeeUpdates,
      personalInfo: directPersonalInfo,
      statutoryIds: directStatutoryIds,
      bankDetails: directBankDetails,
    } = req.body;

    const userObj = await User.findById(userId);
    if (!userObj) {
      return res.status(404).json({ error: 'User not found.' });
    }

    if (userUpdates) {
      if (userUpdates.fullName && userUpdates.fullName.trim()) {
        userObj.fullName = userUpdates.fullName.trim();
      }
      if (userUpdates.email && userUpdates.email.trim()) {
        const normalizedEmail = userUpdates.email.toLowerCase().trim();
        if (normalizedEmail !== userObj.email) {
          const emailExists = await User.findOne({ email: normalizedEmail, _id: { $ne: userId } });
          if (emailExists) {
            return res.status(409).json({ error: `Email "${normalizedEmail}" is already in use.` });
          }
          userObj.email = normalizedEmail;
        }
      }
      if (userUpdates.phone !== undefined) {
        userObj.phone = String(userUpdates.phone).trim();
      }
      if (userUpdates.status && ['active', 'invited', 'disabled'].includes(userUpdates.status)) {
        userObj.status = userUpdates.status;
      }
      if (userUpdates.role && [ROLES.SUPER_ADMIN, ROLES.ADMIN].includes(req.user.role)) {
        userObj.role = userUpdates.role;
      }
      await userObj.save();
    }

    // ── Update or Provision Linked Employee (for HRMS Module) ──
    const personalInfoUpdates = employeeUpdates?.personalInfo || directPersonalInfo;
    const statutoryIdsUpdates = employeeUpdates?.statutoryIds || directStatutoryIds;
    const bankDetailsUpdates = employeeUpdates?.bankDetails || directBankDetails;

    let employeeObj = await Employee.findOne({
      organizationId: orgId,
      $or: [{ userId: userObj._id }, { email: userObj.email }],
    });

    if (personalInfoUpdates || statutoryIdsUpdates || bankDetailsUpdates || employeeUpdates || userUpdates) {
      if (!employeeObj) {
        const empCount = await Employee.countDocuments({ organizationId: orgId });
        const employeeCode = `EMP-${String(empCount + 1).padStart(3, '0')}`;
        employeeObj = new Employee({
          organizationId: orgId,
          userId: userObj._id,
          employeeCode,
          fullName: userObj.fullName,
          email: userObj.email,
          phone: userUpdates?.phone || userObj.phone || '',
          designation: userObj.role ? userObj.role.replace('_', ' ').toUpperCase() : 'EMPLOYEE',
          status: 'active',
          employmentType: 'full_time',
          joiningDate: userObj.createdAt || new Date(),
          personalInfo: {},
          statutoryIds: {},
          bankDetails: {},
        });
      }

      employeeObj.fullName = userObj.fullName;
      employeeObj.email = userObj.email;
      if (!employeeObj.userId) employeeObj.userId = userObj._id;
      if (userUpdates?.phone !== undefined) employeeObj.phone = String(userUpdates.phone).trim();

      if (personalInfoUpdates) {
        employeeObj.personalInfo = employeeObj.personalInfo || {};
        if (personalInfoUpdates.dob !== undefined || personalInfoUpdates.dateOfBirth !== undefined) {
          const rawDob = personalInfoUpdates.dob || personalInfoUpdates.dateOfBirth;
          const dobDate = rawDob ? new Date(rawDob) : null;
          employeeObj.personalInfo.dob = dobDate;
          employeeObj.personalInfo.dateOfBirth = dobDate;
        }
        if (personalInfoUpdates.gender !== undefined) {
          employeeObj.personalInfo.gender = String(personalInfoUpdates.gender).trim();
        }
        if (personalInfoUpdates.maritalStatus !== undefined) {
          employeeObj.personalInfo.maritalStatus = String(personalInfoUpdates.maritalStatus).trim();
        }
        if (personalInfoUpdates.bloodGroup !== undefined) {
          employeeObj.personalInfo.bloodGroup = String(personalInfoUpdates.bloodGroup).trim();
        }
        if (personalInfoUpdates.currentAddress !== undefined) {
          employeeObj.personalInfo.currentAddress = String(personalInfoUpdates.currentAddress).trim();
          employeeObj.personalInfo.address = String(personalInfoUpdates.currentAddress).trim();
        }
        if (personalInfoUpdates.permanentAddress !== undefined) {
          employeeObj.personalInfo.permanentAddress = String(personalInfoUpdates.permanentAddress).trim();
        }
        if (personalInfoUpdates.nationality !== undefined) {
          employeeObj.personalInfo.nationality = String(personalInfoUpdates.nationality).trim();
        }
      }

      if (statutoryIdsUpdates) {
        employeeObj.statutoryIds = employeeObj.statutoryIds || {};
        if (statutoryIdsUpdates.pan !== undefined || statutoryIdsUpdates.taxId !== undefined) {
          const rawPan = statutoryIdsUpdates.pan || statutoryIdsUpdates.taxId || '';
          employeeObj.statutoryIds.pan = String(rawPan).trim().toUpperCase();
          employeeObj.statutoryIds.taxId = String(rawPan).trim().toUpperCase();
        }
        if (statutoryIdsUpdates.aadhaar !== undefined || statutoryIdsUpdates.nationalId !== undefined) {
          const rawAadhaar = statutoryIdsUpdates.aadhaar || statutoryIdsUpdates.nationalId || '';
          employeeObj.statutoryIds.aadhaar = String(rawAadhaar).trim();
          employeeObj.statutoryIds.nationalId = String(rawAadhaar).trim();
        }
        if (statutoryIdsUpdates.uan !== undefined) {
          employeeObj.statutoryIds.uan = String(statutoryIdsUpdates.uan).trim().toUpperCase();
        }
        if (statutoryIdsUpdates.passportNumber !== undefined) {
          employeeObj.statutoryIds.passportNumber = String(statutoryIdsUpdates.passportNumber).trim().toUpperCase();
        }
        if (statutoryIdsUpdates.passportExpiry !== undefined) {
          employeeObj.statutoryIds.passportExpiry = statutoryIdsUpdates.passportExpiry
            ? new Date(statutoryIdsUpdates.passportExpiry)
            : null;
        }
        if (statutoryIdsUpdates.drivingLicense !== undefined) {
          employeeObj.statutoryIds.drivingLicense = String(statutoryIdsUpdates.drivingLicense).trim().toUpperCase();
        }
      }

      if (bankDetailsUpdates) {
        employeeObj.bankDetails = employeeObj.bankDetails || {};
        if (bankDetailsUpdates.accountName !== undefined) employeeObj.bankDetails.accountName = String(bankDetailsUpdates.accountName).trim();
        if (bankDetailsUpdates.accountNumber !== undefined) employeeObj.bankDetails.accountNumber = String(bankDetailsUpdates.accountNumber).trim();
        if (bankDetailsUpdates.bankName !== undefined) employeeObj.bankDetails.bankName = String(bankDetailsUpdates.bankName).trim();
        if (bankDetailsUpdates.ifscOrRouting !== undefined) employeeObj.bankDetails.ifscOrRouting = String(bankDetailsUpdates.ifscOrRouting).trim().toUpperCase();
        if (bankDetailsUpdates.branchName !== undefined) employeeObj.bankDetails.branchName = String(bankDetailsUpdates.branchName).trim();
      }

      await employeeObj.save();
    }

    if (orgUpdates && orgId) {
      const orgObj = await Organization.findById(orgId);
      if (orgObj) {
        if (orgUpdates.name && orgUpdates.name.trim()) {
          orgObj.name = orgUpdates.name.trim();
        }
        if (orgUpdates.timezone && orgUpdates.timezone.trim()) {
          orgObj.timezone = orgUpdates.timezone.trim();
        }
        if (orgUpdates.shiftStartTime && orgUpdates.shiftStartTime.trim()) {
          orgObj.shiftStartTime = orgUpdates.shiftStartTime.trim();
        }
        if (orgUpdates.industry !== undefined) {
          orgObj.industry = orgUpdates.industry?.trim() || null;
        }
        if (orgUpdates.companySize !== undefined) {
          orgObj.companySize = orgUpdates.companySize || null;
        }
        await orgObj.save();
      }
    }

    return res.status(200).json({
      message: 'Profile updated successfully.',
      user: {
        id: userObj._id.toString(),
        fullName: userObj.fullName,
        email: userObj.email,
        phone: userObj.phone || employeeObj?.phone || '',
        role: userObj.role,
        status: userObj.status,
      },
      employee: employeeObj ? {
        id: employeeObj._id.toString(),
        employeeCode: employeeObj.employeeCode,
        personalInfo: employeeObj.personalInfo,
        statutoryIds: employeeObj.statutoryIds,
        bankDetails: employeeObj.bankDetails,
      } : null,
    });
  } catch (err) {
    console.error('[updateMyProfile] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to update profile.' });
  }
};

/**
 * DELETE /api/v1/users/me/profile
 * Soft-deletes / disables the current user profile.
 */
const deleteMyProfile = async (req, res) => {
  try {
    const userId = req.user._id;
    await User.findByIdAndUpdate(userId, { status: 'disabled' });
    return res.status(200).json({ message: 'Profile deleted successfully.' });
  } catch (err) {
    console.error('[deleteMyProfile] Error:', err);
    return res.status(500).json({ error: 'Failed to delete profile.' });
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/v1/users
// ─────────────────────────────────────────────────────────

/**
 * Lists accounts in the current organization.
 * Accessible to super_admin, admin, and hr.
 */
const getUsers = async (req, res) => {
  try {
    const orgId = req.organizationId;
    const users = await User.find({
      organizationId: orgId,
      status: { $ne: 'disabled' },
    })
      .select('-passwordHash -refreshTokenHash')
      .sort({ createdAt: -1 })
      .lean();

    const mapped = users.map((u) => ({
      id: u._id.toString(),
      fullName: u.fullName,
      email: u.email,
      role: u.role,
      status: u.status,
      createdAt: u.createdAt,
    }));

    return res.status(200).json({ users: mapped });
  } catch (err) {
    console.error('[getUsers] Error:', err);
    return res.status(500).json({ error: 'Failed to retrieve accounts list.' });
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/v1/users
// ─────────────────────────────────────────────────────────

/**
 * Creates a new user account in the organization.
 * - Super Admin / Admin: Can provision all standard roles (admin, manager, hr, recruiter, sales, finance, inventory_manager, employee, intern).
 * - HR: Can ONLY provision subordinate roles (employee, intern, recruiter).
 */
const createUser = async (req, res) => {
  try {
    const { fullName, email, password, role } = req.body;
    const callerRole = req.user.role;
    const orgId = req.organizationId;

    if (!fullName || !fullName.trim()) {
      return res.status(400).json({ error: 'Full name is required.' });
    }

    if (!email || !email.trim()) {
      return res.status(400).json({ error: 'Email address is required.' });
    }

    if (!password || password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }

    if (!role) {
      return res.status(400).json({ error: 'Role is required.' });
    }

    // Role hierarchy authorization check
    if (callerRole === ROLES.HR) {
      if (!HR_ALLOWED_ROLES.includes(role)) {
        return res.status(403).json({
          error: `HR accounts are only authorized to create Employee, Intern, or Recruiter roles. Cannot assign role: "${role}".`,
        });
      }
    } else if (callerRole === ROLES.SUPER_ADMIN || callerRole === ROLES.ADMIN) {
      if (!ADMIN_ALLOWED_ROLES.includes(role)) {
        return res.status(400).json({
          error: `Invalid role: "${role}". Allowed roles: ${ADMIN_ALLOWED_ROLES.join(', ')}.`,
        });
      }
    } else {
      return res.status(403).json({ error: 'Access denied. You do not have permission to create accounts.' });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Check if account with same email exists anywhere in the system (must be globally unique for login)
    const existing = await User.findOne({
      email: normalizedEmail,
    });

    if (existing) {
      return res.status(409).json({
        error: `An account with email "${normalizedEmail}" already exists.`,
      });
    }

    const passwordHash = await hashPassword(password);

    const newUser = await User.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      passwordHash,
      role,
      organizationId: orgId,
      status: 'active',
    });

    // Also auto-provision linked Employee record for HRMS
    try {
      const existingEmp = await Employee.findOne({ organizationId: orgId, email: normalizedEmail });
      if (!existingEmp) {
        const empCount = await Employee.countDocuments({ organizationId: orgId });
        const employeeCode = `EMP-${String(empCount + 1).padStart(3, '0')}`;
        await Employee.create({
          organizationId: orgId,
          userId: newUser._id,
          employeeCode,
          fullName: newUser.fullName,
          email: normalizedEmail,
          designation: role.replace('_', ' ').toUpperCase(),
          status: 'active',
          employmentType: 'full_time',
          joiningDate: new Date(),
        });
      } else if (!existingEmp.userId) {
        existingEmp.userId = newUser._id;
        await existingEmp.save();
      }
    } catch (empErr) {
      console.warn('[createUser] Employee auto-provision warning:', empErr.message);
    }

    // Record audit log
    await createAuditLog({
      organizationId: orgId.toString(),
      actor: req.user._id.toString(),
      action: 'user_created',
      entity: 'User',
      entityId: newUser._id.toString(),
      metadata: {
        role,
        email: normalizedEmail,
        createdByRole: callerRole,
      },
    });

    return res.status(201).json({
      message: 'Account created successfully.',
      user: {
        id: newUser._id.toString(),
        fullName: newUser.fullName,
        email: newUser.email,
        role: newUser.role,
        status: newUser.status,
        createdAt: newUser.createdAt,
      },
    });
  } catch (err) {
    console.error('[createUser] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to create user account.' });
  }
};

module.exports = {
  getMe,
  getMyProfile,
  updateMyProfile,
  deleteMyProfile,
  getUsers,
  createUser,
};
