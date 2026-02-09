const express = require('express');
const { MessagingResponse } = require('twilio').twiml;
const db = require('./database');

const app = express();
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// Track user session states
const userSessions = new Map();

function getSession(from) {
  if (!userSessions.has(from)) {
    userSessions.set(from, { state: 'main_menu', data: {} });
  }
  return userSessions.get(from);
}

function resetSession(from) {
  userSessions.set(from, { state: 'main_menu', data: {} });
}

// ── Message handler ──────────────────────────────────────────────

app.post('/webhook', (req, res) => {
  const incomingMsg = (req.body.Body || '').trim();
  const from = req.body.From || '';
  const twiml = new MessagingResponse();

  const reply = handleMessage(from, incomingMsg);
  twiml.message(reply);

  res.type('text/xml');
  res.send(twiml.toString());
});

function handleMessage(from, msg) {
  const session = getSession(from);

  // Global commands
  if (msg === '0' || msg === 'תפריט' || msg === 'menu') {
    resetSession(from);
    return mainMenu();
  }

  // Route based on current state
  switch (session.state) {
    case 'main_menu':
      return handleMainMenu(from, msg, session);
    case 'search_menu':
      return handleSearchMenu(from, msg, session);
    case 'search_by_category':
      return handleSearchByCategory(from, msg, session);
    case 'search_by_budget':
      return handleSearchByBudget(from, msg, session);
    case 'search_by_keyword':
      return handleSearchByKeyword(from, msg, session);
    case 'proposal_select_job':
      return handleProposalSelectJob(from, msg, session);
    case 'proposal_enter_name':
      return handleProposalName(from, msg, session);
    case 'proposal_enter_amount':
      return handleProposalAmount(from, msg, session);
    case 'proposal_enter_message':
      return handleProposalMessage(from, msg, session);
    case 'proposal_confirm':
      return handleProposalConfirm(from, msg, session);
    case 'status_menu':
      return handleStatusMenu(from, msg, session);
    case 'status_select_project':
      return handleStatusSelectProject(from, msg, session);
    case 'status_update_progress':
      return handleStatusUpdateProgress(from, msg, session);
    case 'status_update_milestone':
      return handleStatusUpdateMilestone(from, msg, session);
    case 'reports_menu':
      return handleReportsMenu(from, msg, session);
    // ── Lead form states ──
    case 'leads_menu':
      return handleLeadsMenu(from, msg, session);
    case 'lead_partner_a_name':
      return handleLeadPartnerAName(from, msg, session);
    case 'lead_partner_a_phone':
      return handleLeadPartnerAPhone(from, msg, session);
    case 'lead_partner_a_email':
      return handleLeadPartnerAEmail(from, msg, session);
    case 'lead_partner_b_name':
      return handleLeadPartnerBName(from, msg, session);
    case 'lead_partner_b_phone':
      return handleLeadPartnerBPhone(from, msg, session);
    case 'lead_partner_b_email':
      return handleLeadPartnerBEmail(from, msg, session);
    case 'lead_dominant':
      return handleLeadDominant(from, msg, session);
    case 'lead_decision_maker':
      return handleLeadDecisionMaker(from, msg, session);
    case 'lead_money_manager':
      return handleLeadMoneyManager(from, msg, session);
    case 'lead_stable_partner':
      return handleLeadStablePartner(from, msg, session);
    case 'lead_priority_speed':
      return handleLeadPrioritySpeed(from, msg, session);
    case 'lead_priority_cleanliness':
      return handleLeadPriorityCleanliness(from, msg, session);
    case 'lead_who_lives':
      return handleLeadWhoLives(from, msg, session);
    case 'lead_finish_level':
      return handleLeadFinishLevel(from, msg, session);
    case 'lead_address_street':
      return handleLeadAddressStreet(from, msg, session);
    case 'lead_address_city':
      return handleLeadAddressCity(from, msg, session);
    case 'lead_address_house':
      return handleLeadAddressHouse(from, msg, session);
    case 'lead_address_entrance':
      return handleLeadAddressEntrance(from, msg, session);
    case 'lead_address_apartment':
      return handleLeadAddressApartment(from, msg, session);
    case 'lead_address_floor':
      return handleLeadAddressFloor(from, msg, session);
    case 'lead_contact_source':
      return handleLeadContactSource(from, msg, session);
    case 'lead_invoice_name':
      return handleLeadInvoiceName(from, msg, session);
    case 'lead_notes':
      return handleLeadNotes(from, msg, session);
    case 'lead_confirm':
      return handleLeadConfirm(from, msg, session);
    // ── Lead management states ──
    case 'lead_view_list':
      return handleLeadViewList(from, msg, session);
    case 'lead_detail':
      return handleLeadDetail(from, msg, session);
    case 'lead_follow_up_note':
      return handleLeadFollowUpNote(from, msg, session);
    case 'lead_change_status':
      return handleLeadChangeStatus(from, msg, session);
    // ── Work order states ──
    case 'wo_select_job':
      return handleWOSelectJob(from, msg, session);
    case 'wo_title':
      return handleWOTitle(from, msg, session);
    case 'wo_description':
      return handleWODescription(from, msg, session);
    case 'wo_items':
      return handleWOItems(from, msg, session);
    case 'wo_confirm':
      return handleWOConfirm(from, msg, session);
    // ── Notifications ──
    case 'notifications_menu':
      return handleNotificationsMenu(from, msg, session);
    default:
      resetSession(from);
      return mainMenu();
  }
}

// ── Main Menu ────────────────────────────────────────────────────

function mainMenu() {
  const unread = db.getUnreadNotifications();
  const notifBadge = unread.length > 0 ? ` (${unread.length})` : '';
  return [
    '🏠 *תפריט ראשי*',
    '━━━━━━━━━━━━━━━',
    '',
    '1️⃣  חיפוש עבודות',
    '2️⃣  הגשת הצעה',
    '3️⃣  עדכון סטטוס פרויקט',
    '4️⃣  דוחות ויעדים',
    '5️⃣  צפייה בכל העבודות',
    '6️⃣  ניהול לידים',
    '7️⃣  הזמנת עבודה',
    `8️⃣  התראות${notifBadge}`,
    '',
    '━━━━━━━━━━━━━━━',
    '_שלח 0 בכל שלב לחזרה לתפריט_',
  ].join('\n');
}

function handleMainMenu(from, msg, session) {
  switch (msg) {
    case '1':
      session.state = 'search_menu';
      return searchMenu();
    case '2':
      session.state = 'proposal_select_job';
      return proposalJobList();
    case '3':
      session.state = 'status_menu';
      return statusMenu();
    case '4':
      session.state = 'reports_menu';
      return reportsMenu();
    case '5':
      return allJobsList();
    case '6':
      session.state = 'leads_menu';
      return leadsMenu();
    case '7':
      session.state = 'wo_select_job';
      return workOrderJobList();
    case '8':
      session.state = 'notifications_menu';
      return notificationsMenu();
    default:
      return 'לא הבנתי 🤔\nשלח מספר מ-1 עד 8\n\n' + mainMenu();
  }
}

// ── Search ───────────────────────────────────────────────────────

function searchMenu() {
  return [
    '🔍 *חיפוש עבודות*',
    '━━━━━━━━━━━━━━━',
    '',
    '1️⃣  חיפוש לפי קטגוריה',
    '2️⃣  חיפוש לפי תקציב',
    '3️⃣  חיפוש לפי מילת מפתח',
    '4️⃣  עבודות פתוחות בלבד',
    '',
    '_0 - חזרה לתפריט ראשי_',
  ].join('\n');
}

function handleSearchMenu(from, msg, session) {
  switch (msg) {
    case '1': {
      session.state = 'search_by_category';
      const categories = db.getCategories();
      const lines = ['📂 *בחר קטגוריה:*', ''];
      let i = 1;
      for (const [key, label] of Object.entries(categories)) {
        lines.push(`${i}️⃣  ${label}`);
        i++;
      }
      lines.push('', '_0 - חזרה לתפריט ראשי_');
      session.data.categoryKeys = Object.keys(categories);
      return lines.join('\n');
    }
    case '2':
      session.state = 'search_by_budget';
      return [
        '💰 *חיפוש לפי תקציב*',
        '',
        'שלח טווח תקציב בפורמט:',
        '*מינימום-מקסימום*',
        '',
        'דוגמה: 5000-20000',
        '',
        '_0 - חזרה לתפריט ראשי_',
      ].join('\n');
    case '3':
      session.state = 'search_by_keyword';
      return [
        '🔎 *חיפוש לפי מילת מפתח*',
        '',
        'שלח מילת מפתח לחיפוש:',
        '',
        '_0 - חזרה לתפריט ראשי_',
      ].join('\n');
    case '4': {
      resetSession(from);
      const openJobs = db.getJobsByStatus('open');
      if (openJobs.length === 0) {
        return 'אין עבודות פתוחות כרגע.\n\n' + mainMenu();
      }
      return formatJobList('📋 עבודות פתוחות', openJobs) + '\n\n' + mainMenu();
    }
    default:
      return 'בחר אפשרות 1-4\n\n' + searchMenu();
  }
}

function handleSearchByCategory(from, msg, session) {
  const idx = parseInt(msg) - 1;
  const keys = session.data.categoryKeys;
  if (isNaN(idx) || idx < 0 || idx >= keys.length) {
    return 'בחירה לא תקינה, נסה שוב.';
  }
  const category = keys[idx];
  const jobs = db.getJobsByCategory(category);
  resetSession(from);
  if (jobs.length === 0) {
    return `לא נמצאו עבודות בקטגוריה זו.\n\n` + mainMenu();
  }
  const catLabel = db.getCategories()[category];
  return formatJobList(`📂 עבודות - ${catLabel}`, jobs) + '\n\n' + mainMenu();
}

function handleSearchByBudget(from, msg, session) {
  const parts = msg.split('-').map((s) => parseInt(s.trim()));
  if (parts.length !== 2 || isNaN(parts[0]) || isNaN(parts[1])) {
    return 'פורמט לא תקין.\nשלח בפורמט: מינימום-מקסימום\nדוגמה: 5000-20000';
  }
  const [min, max] = parts;
  const jobs = db.getJobsByBudget(min, max);
  resetSession(from);
  if (jobs.length === 0) {
    return `לא נמצאו עבודות בטווח ₪${min.toLocaleString()}-₪${max.toLocaleString()}\n\n` + mainMenu();
  }
  return formatJobList(`💰 עבודות בטווח ₪${min.toLocaleString()}-₪${max.toLocaleString()}`, jobs) + '\n\n' + mainMenu();
}

function handleSearchByKeyword(from, msg, session) {
  const jobs = db.searchJobs(msg);
  resetSession(from);
  if (jobs.length === 0) {
    return `לא נמצאו עבודות עבור "${msg}"\n\n` + mainMenu();
  }
  return formatJobList(`🔎 תוצאות חיפוש: "${msg}"`, jobs) + '\n\n' + mainMenu();
}

// ── Proposals ────────────────────────────────────────────────────

function proposalJobList() {
  const openJobs = db.getJobsByStatus('open');
  if (openJobs.length === 0) {
    return 'אין עבודות פתוחות להגשת הצעות.\n\n' + mainMenu();
  }
  const lines = ['📝 *הגשת הצעה - בחר עבודה:*', ''];
  openJobs.forEach((job, i) => {
    lines.push(`*${i + 1}.* ${job.title} (${job.id})`);
    lines.push(`   💰 תקציב: ₪${job.budget.toLocaleString()}`);
    lines.push('');
  });
  lines.push('_שלח מספר העבודה או 0 לחזרה_');
  return lines.join('\n');
}

function handleProposalSelectJob(from, msg, session) {
  const openJobs = db.getJobsByStatus('open');
  const idx = parseInt(msg) - 1;
  if (isNaN(idx) || idx < 0 || idx >= openJobs.length) {
    return 'בחירה לא תקינה. שלח מספר עבודה.';
  }
  session.data.selectedJob = openJobs[idx];
  session.state = 'proposal_enter_name';
  return `נבחרה: *${openJobs[idx].title}*\n\n📛 מה שמך המלא?`;
}

function handleProposalName(from, msg, session) {
  session.data.freelancerName = msg;
  session.state = 'proposal_enter_amount';
  return `שלום ${msg}! 👋\n\n💰 מה הסכום המוצע שלך? (מספר בלבד)\nתקציב העבודה: ₪${session.data.selectedJob.budget.toLocaleString()}`;
}

function handleProposalAmount(from, msg, session) {
  const amount = parseInt(msg.replace(/[,₪]/g, ''));
  if (isNaN(amount) || amount <= 0) {
    return 'סכום לא תקין. שלח מספר בלבד (לדוגמה: 15000)';
  }
  session.data.proposalAmount = amount;
  session.state = 'proposal_enter_message';
  return '✏️ כתוב הודעה קצרה למציע העבודה (למה כדאי לבחור בך):';
}

function handleProposalMessage(from, msg, session) {
  session.data.proposalMessage = msg;
  session.state = 'proposal_confirm';
  const job = session.data.selectedJob;
  return [
    '📋 *סיכום ההצעה:*',
    '━━━━━━━━━━━━━━━',
    `📌 עבודה: ${job.title}`,
    `👤 שם: ${session.data.freelancerName}`,
    `💰 סכום: ₪${session.data.proposalAmount.toLocaleString()}`,
    `✏️ הודעה: ${session.data.proposalMessage}`,
    '━━━━━━━━━━━━━━━',
    '',
    '1️⃣  אישור ושליחה',
    '2️⃣  ביטול',
  ].join('\n');
}

function handleProposalConfirm(from, msg, session) {
  if (msg === '1') {
    const proposal = db.addProposal({
      jobId: session.data.selectedJob.id,
      freelancer: session.data.freelancerName,
      phone: from,
      amount: session.data.proposalAmount,
      message: session.data.proposalMessage,
    });
    resetSession(from);
    return [
      '✅ *ההצעה נשלחה בהצלחה!*',
      '',
      `📋 מספר הצעה: ${proposal.id}`,
      `📌 עבודה: ${session.data.selectedJob?.title || 'N/A'}`,
      '',
      'תקבל עדכון כשתהיה תשובה.',
      '',
      mainMenu(),
    ].join('\n');
  }
  resetSession(from);
  return '❌ ההצעה בוטלה.\n\n' + mainMenu();
}

// ── Status Updates ───────────────────────────────────────────────

function statusMenu() {
  const projects = db.getActiveProjects();
  if (projects.length === 0) {
    return 'אין פרויקטים פעילים כרגע.\n\n' + mainMenu();
  }
  const lines = ['📊 *עדכון סטטוס - בחר פרויקט:*', ''];
  projects.forEach((proj, i) => {
    const progressBar = buildProgressBar(proj.progress);
    lines.push(`*${i + 1}.* ${proj.title}`);
    lines.push(`   👤 ${proj.freelancer}`);
    lines.push(`   ${progressBar} ${proj.progress}%`);
    lines.push('');
  });
  lines.push('_שלח מספר פרויקט או 0 לחזרה_');
  return lines.join('\n');
}

function handleStatusMenu(from, msg, session) {
  const projects = db.getActiveProjects();
  const idx = parseInt(msg) - 1;
  if (isNaN(idx) || idx < 0 || idx >= projects.length) {
    return 'בחירה לא תקינה.';
  }
  session.data.selectedProject = projects[idx];
  session.state = 'status_select_project';
  return formatProjectDetail(projects[idx]);
}

function handleStatusSelectProject(from, msg, session) {
  switch (msg) {
    case '1':
      session.state = 'status_update_progress';
      return '📊 שלח אחוז התקדמות חדש (0-100):';
    case '2':
      session.state = 'status_update_milestone';
      return formatMilestoneSelection(session.data.selectedProject);
    default:
      return 'בחר 1 או 2';
  }
}

function handleStatusUpdateProgress(from, msg, session) {
  const progress = parseInt(msg);
  if (isNaN(progress) || progress < 0 || progress > 100) {
    return 'שלח מספר בין 0 ל-100';
  }
  const project = session.data.selectedProject;
  db.updateProjectProgress(project.id, progress);
  resetSession(from);
  const bar = buildProgressBar(progress);
  return [
    '✅ *ההתקדמות עודכנה!*',
    '',
    `📌 ${project.title}`,
    `${bar} ${progress}%`,
    '',
    mainMenu(),
  ].join('\n');
}

function handleStatusUpdateMilestone(from, msg, session) {
  const project = session.data.selectedProject;
  const pendingMilestones = project.milestones.filter(
    (m) => m.status !== 'completed'
  );
  const idx = parseInt(msg) - 1;
  if (isNaN(idx) || idx < 0 || idx >= pendingMilestones.length) {
    return 'בחירה לא תקינה.';
  }
  const milestone = pendingMilestones[idx];
  db.updateMilestoneStatus(project.id, milestone.name, 'completed');
  resetSession(from);
  return [
    '✅ *אבן דרך הושלמה!*',
    '',
    `📌 ${project.title}`,
    `✔️ ${milestone.name}`,
    '',
    mainMenu(),
  ].join('\n');
}

// ── Reports ──────────────────────────────────────────────────────

function reportsMenu() {
  return [
    '📈 *דוחות ויעדים*',
    '━━━━━━━━━━━━━━━',
    '',
    '1️⃣  דוח יעדים חודשי',
    '2️⃣  סיכום פרויקטים',
    '3️⃣  סטטיסטיקות כלליות',
    '',
    '_0 - חזרה לתפריט ראשי_',
  ].join('\n');
}

function handleReportsMenu(from, msg, session) {
  switch (msg) {
    case '1':
      resetSession(from);
      return monthlyTargetsReport() + '\n\n' + mainMenu();
    case '2':
      resetSession(from);
      return projectsSummaryReport() + '\n\n' + mainMenu();
    case '3':
      resetSession(from);
      return generalStatsReport() + '\n\n' + mainMenu();
    default:
      return 'בחר אפשרות 1-3\n\n' + reportsMenu();
  }
}

function monthlyTargetsReport() {
  const targets = db.getTargets();
  const { monthly, current } = targets;

  const revenuePercent = Math.round((current.revenue / monthly.revenue) * 100);
  const jobsPercent = Math.round((current.newJobs / monthly.newJobs) * 100);
  const completedPercent = Math.round((current.completedProjects / monthly.completedProjects) * 100);
  const proposalsPercent = Math.round((current.newProposals / monthly.newProposals) * 100);

  return [
    '🎯 *דוח יעדים חודשי*',
    '━━━━━━━━━━━━━━━',
    '',
    `💰 *הכנסות*`,
    `   ${buildProgressBar(revenuePercent)} ${revenuePercent}%`,
    `   ₪${current.revenue.toLocaleString()} / ₪${monthly.revenue.toLocaleString()}`,
    '',
    `📋 *עבודות חדשות*`,
    `   ${buildProgressBar(jobsPercent)} ${jobsPercent}%`,
    `   ${current.newJobs} / ${monthly.newJobs}`,
    '',
    `✅ *פרויקטים שהושלמו*`,
    `   ${buildProgressBar(completedPercent)} ${completedPercent}%`,
    `   ${current.completedProjects} / ${monthly.completedProjects}`,
    '',
    `📝 *הצעות חדשות*`,
    `   ${buildProgressBar(proposalsPercent)} ${proposalsPercent}%`,
    `   ${current.newProposals} / ${monthly.newProposals}`,
  ].join('\n');
}

function projectsSummaryReport() {
  const projects = db.getAllProjects();
  const active = projects.filter((p) => p.status === 'in_progress');
  const completed = projects.filter((p) => p.status === 'completed');

  const lines = [
    '📊 *סיכום פרויקטים*',
    '━━━━━━━━━━━━━━━',
    '',
    `סה"כ פרויקטים: ${projects.length}`,
    `🔄 פעילים: ${active.length}`,
    `✅ הושלמו: ${completed.length}`,
    '',
  ];

  if (active.length > 0) {
    lines.push('*פרויקטים פעילים:*');
    active.forEach((p) => {
      lines.push(`  📌 ${p.title}`);
      lines.push(`     ${buildProgressBar(p.progress)} ${p.progress}%`);
      lines.push(`     👤 ${p.freelancer}`);
      lines.push('');
    });
  }

  return lines.join('\n');
}

function generalStatsReport() {
  const data = db.getData();
  const totalJobs = data.jobs.length;
  const openJobs = data.jobs.filter((j) => j.status === 'open').length;
  const inProgressJobs = data.jobs.filter((j) => j.status === 'in_progress').length;
  const completedJobs = data.jobs.filter((j) => j.status === 'completed').length;
  const totalProposals = data.proposals.length;
  const pendingProposals = data.proposals.filter((p) => p.status === 'pending').length;
  const totalBudget = data.jobs.reduce((sum, j) => sum + j.budget, 0);

  return [
    '📉 *סטטיסטיקות כלליות*',
    '━━━━━━━━━━━━━━━',
    '',
    `📋 סה"כ עבודות: ${totalJobs}`,
    `   🟢 פתוחות: ${openJobs}`,
    `   🔄 בתהליך: ${inProgressJobs}`,
    `   ✅ הושלמו: ${completedJobs}`,
    '',
    `📝 סה"כ הצעות: ${totalProposals}`,
    `   ⏳ ממתינות: ${pendingProposals}`,
    '',
    `💰 סה"כ תקציבים: ₪${totalBudget.toLocaleString()}`,
    `💰 ממוצע לעבודה: ₪${Math.round(totalBudget / totalJobs).toLocaleString()}`,
  ].join('\n');
}

// ── Leads Menu ──────────────────────────────────────────────────

function leadsMenu() {
  return [
    '👥 *ניהול לידים*',
    '━━━━━━━━━━━━━━━',
    '',
    '1️⃣  הוספת ליד חדש',
    '2️⃣  צפייה בכל הלידים',
    '3️⃣  לידים חדשים',
    '4️⃣  לידים שנשלחה להם הצעה',
    '5️⃣  לידים פעילים',
    '',
    '_0 - חזרה לתפריט ראשי_',
  ].join('\n');
}

function handleLeadsMenu(from, msg, session) {
  switch (msg) {
    case '1':
      session.state = 'lead_partner_a_name';
      session.data.newLead = {};
      return [
        '📝 *הוספת ליד חדש*',
        '━━━━━━━━━━━━━━━',
        '',
        '👤 *פרטי בן/בת זוג א:*',
        'מה השם המלא?',
      ].join('\n');
    case '2':
      session.state = 'lead_view_list';
      session.data.leadFilter = 'all';
      return formatLeadsList('all');
    case '3':
      session.state = 'lead_view_list';
      session.data.leadFilter = 'new';
      return formatLeadsList('new');
    case '4':
      session.state = 'lead_view_list';
      session.data.leadFilter = 'proposal_sent';
      return formatLeadsList('proposal_sent');
    case '5':
      session.state = 'lead_view_list';
      session.data.leadFilter = 'active';
      return formatLeadsList('active');
    default:
      return 'בחר אפשרות 1-5\n\n' + leadsMenu();
  }
}

// ── Lead Form: Partner A ────────────────────────────────────────

function handleLeadPartnerAName(from, msg, session) {
  session.data.newLead.partnerA = { name: msg, phone: '', email: '' };
  session.state = 'lead_partner_a_phone';
  return '📱 מספר טלפון של ' + msg + ':';
}

function handleLeadPartnerAPhone(from, msg, session) {
  session.data.newLead.partnerA.phone = msg;
  session.state = 'lead_partner_a_email';
  return '📧 אימייל של ' + session.data.newLead.partnerA.name + ':\n_(שלח - לדילוג)_';
}

function handleLeadPartnerAEmail(from, msg, session) {
  session.data.newLead.partnerA.email = msg === '-' ? '' : msg;
  session.state = 'lead_partner_b_name';
  return [
    '👤 *פרטי בן/בת זוג ב:*',
    'מה השם המלא?',
    '',
    '_(שלח - לדילוג אם אין בן/בת זוג)_',
  ].join('\n');
}

// ── Lead Form: Partner B ────────────────────────────────────────

function handleLeadPartnerBName(from, msg, session) {
  if (msg === '-') {
    session.data.newLead.partnerB = { name: '', phone: '', email: '' };
    session.state = 'lead_dominant';
    return skipToSoloLeadQuestions(session);
  }
  session.data.newLead.partnerB = { name: msg, phone: '', email: '' };
  session.state = 'lead_partner_b_phone';
  return '📱 מספר טלפון של ' + msg + ':\n_(שלח - לדילוג)_';
}

function handleLeadPartnerBPhone(from, msg, session) {
  session.data.newLead.partnerB.phone = msg === '-' ? '' : msg;
  session.state = 'lead_partner_b_email';
  return '📧 אימייל של ' + session.data.newLead.partnerB.name + ':\n_(שלח - לדילוג)_';
}

function handleLeadPartnerBEmail(from, msg, session) {
  session.data.newLead.partnerB.email = msg === '-' ? '' : msg;
  session.state = 'lead_dominant';
  const nameA = session.data.newLead.partnerA.name;
  const nameB = session.data.newLead.partnerB.name;
  return [
    '⚡ *דינמיקת הזוג*',
    '━━━━━━━━━━━━━━━',
    '',
    '*מי יותר דומיננטי מבני הזוג?*',
    '',
    `1️⃣  ${nameA}`,
    `2️⃣  ${nameB}`,
    '3️⃣  שניהם שווה',
  ].join('\n');
}

function skipToSoloLeadQuestions(session) {
  session.state = 'lead_priority_speed';
  session.data.newLead.dominantPartner = 'A';
  session.data.newLead.decisionMaker = 'A';
  session.data.newLead.moneyManager = 'A';
  session.data.newLead.stablePartner = 'A';
  return [
    '⭐ *סדרי עדיפויות*',
    '━━━━━━━━━━━━━━━',
    '',
    '*כמה חשובה מהירות?* (1-5)',
    '1 = לא חשוב, 5 = חשוב מאוד',
  ].join('\n');
}

// ── Lead Form: Couple Dynamics ──────────────────────────────────

function handleLeadDominant(from, msg, session) {
  const valid = { '1': 'A', '2': 'B', '3': 'both' };
  if (!valid[msg]) return 'בחר 1, 2 או 3';
  session.data.newLead.dominantPartner = valid[msg];
  session.state = 'lead_decision_maker';
  const nameA = session.data.newLead.partnerA.name;
  const nameB = session.data.newLead.partnerB.name;
  return [
    '*מי מבצע את ההחלטה הסופית?*',
    '',
    `1️⃣  ${nameA}`,
    `2️⃣  ${nameB}`,
    '3️⃣  שניהם ביחד',
  ].join('\n');
}

function handleLeadDecisionMaker(from, msg, session) {
  const valid = { '1': 'A', '2': 'B', '3': 'both' };
  if (!valid[msg]) return 'בחר 1, 2 או 3';
  session.data.newLead.decisionMaker = valid[msg];
  session.state = 'lead_money_manager';
  const nameA = session.data.newLead.partnerA.name;
  const nameB = session.data.newLead.partnerB.name;
  return [
    '*מי אחראי על הכסף?*',
    '',
    `1️⃣  ${nameA}`,
    `2️⃣  ${nameB}`,
    '3️⃣  שניהם ביחד',
  ].join('\n');
}

function handleLeadMoneyManager(from, msg, session) {
  const valid = { '1': 'A', '2': 'B', '3': 'both' };
  if (!valid[msg]) return 'בחר 1, 2 או 3';
  session.data.newLead.moneyManager = valid[msg];
  session.state = 'lead_stable_partner';
  const nameA = session.data.newLead.partnerA.name;
  const nameB = session.data.newLead.partnerB.name;
  return [
    '*מי יציב יותר מבני הזוג?*',
    '',
    `1️⃣  ${nameA}`,
    `2️⃣  ${nameB}`,
    '3️⃣  שניהם שווה',
  ].join('\n');
}

function handleLeadStablePartner(from, msg, session) {
  const valid = { '1': 'A', '2': 'B', '3': 'both' };
  if (!valid[msg]) return 'בחר 1, 2 או 3';
  session.data.newLead.stablePartner = valid[msg];
  session.state = 'lead_priority_speed';
  return [
    '⭐ *סדרי עדיפויות*',
    '━━━━━━━━━━━━━━━',
    '',
    '*כמה חשובה מהירות?* (1-5)',
    '1 = לא חשוב, 5 = חשוב מאוד',
  ].join('\n');
}

// ── Lead Form: Priorities ───────────────────────────────────────

function handleLeadPrioritySpeed(from, msg, session) {
  const val = parseInt(msg);
  if (isNaN(val) || val < 1 || val > 5) return 'שלח מספר בין 1 ל-5';
  if (!session.data.newLead.priorities) session.data.newLead.priorities = {};
  session.data.newLead.priorities.speed = val;
  session.state = 'lead_priority_cleanliness';
  return [
    '*כמה חשוב ניקיון?* (1-5)',
    '1 = לא חשוב, 5 = חשוב מאוד',
  ].join('\n');
}

function handleLeadPriorityCleanliness(from, msg, session) {
  const val = parseInt(msg);
  if (isNaN(val) || val < 1 || val > 5) return 'שלח מספר בין 1 ל-5';
  session.data.newLead.priorities.cleanliness = val;
  session.state = 'lead_who_lives';
  return [
    '🏠 *מי יגור בדירה?*',
    '',
    '1️⃣  שניהם',
    '2️⃣  רק בן/בת זוג א',
    '3️⃣  רק בן/בת זוג ב',
    '4️⃣  אחר (משפחה וכו׳)',
  ].join('\n');
}

function handleLeadWhoLives(from, msg, session) {
  const options = {
    '1': 'שניהם',
    '2': session.data.newLead.partnerA.name,
    '3': session.data.newLead.partnerB?.name || 'בן/בת זוג ב',
    '4': 'אחר',
  };
  if (!options[msg]) return 'בחר 1-4';
  session.data.newLead.whoLivesInApartment = options[msg];
  session.state = 'lead_finish_level';
  return [
    '🎨 *רמת פינישים*',
    '━━━━━━━━━━━━━━━',
    '',
    '1️⃣  רמה גבוהה',
    '2️⃣  רמה בינונית',
    '3️⃣  רמה נמוכה',
  ].join('\n');
}

function handleLeadFinishLevel(from, msg, session) {
  const levels = { '1': 'high', '2': 'medium', '3': 'low' };
  if (!levels[msg]) return 'בחר 1, 2 או 3';
  session.data.newLead.finishLevel = levels[msg];
  session.state = 'lead_address_street';
  return [
    '📍 *כתובת*',
    '━━━━━━━━━━━━━━━',
    '',
    'מה שם הרחוב?',
  ].join('\n');
}

// ── Lead Form: Address (optional fields) ────────────────────────

function handleLeadAddressStreet(from, msg, session) {
  session.data.newLead.address = { street: msg };
  session.state = 'lead_address_city';
  return 'עיר:';
}

function handleLeadAddressCity(from, msg, session) {
  session.data.newLead.address.city = msg;
  session.state = 'lead_address_house';
  return 'מספר בית:\n_(שלח - לדילוג)_';
}

function handleLeadAddressHouse(from, msg, session) {
  session.data.newLead.address.houseNumber = msg === '-' ? '' : msg;
  session.state = 'lead_address_entrance';
  return 'כניסה:\n_(שלח - לדילוג)_';
}

function handleLeadAddressEntrance(from, msg, session) {
  session.data.newLead.address.entrance = msg === '-' ? '' : msg;
  session.state = 'lead_address_apartment';
  return 'דירה:\n_(שלח - לדילוג)_';
}

function handleLeadAddressApartment(from, msg, session) {
  session.data.newLead.address.apartment = msg === '-' ? '' : msg;
  session.state = 'lead_address_floor';
  return 'קומה:\n_(שלח - לדילוג)_';
}

function handleLeadAddressFloor(from, msg, session) {
  session.data.newLead.address.floor = msg === '-' ? '' : msg;
  session.state = 'lead_contact_source';
  return [
    '📞 *איך פנה הליד?*',
    '',
    '1️⃣  וואטסאפ',
    '2️⃣  אימייל',
    '3️⃣  טלפון',
    '4️⃣  אתר',
    '5️⃣  המלצה',
    '6️⃣  אחר',
  ].join('\n');
}

// ── Lead Form: Contact & Invoice ────────────────────────────────

function handleLeadContactSource(from, msg, session) {
  const sources = {
    '1': 'whatsapp',
    '2': 'email',
    '3': 'phone',
    '4': 'website',
    '5': 'referral',
    '6': 'other',
  };
  if (!sources[msg]) return 'בחר 1-6';
  session.data.newLead.contactSource = sources[msg];
  session.data.newLead.contactTime = new Date().toISOString();
  session.state = 'lead_invoice_name';

  // Auto-fill invoice name from partner A
  const autoName = session.data.newLead.partnerA.name;
  return [
    '🧾 *שם לחשבונית*',
    '',
    `השם ייכנס אוטומטית: *${autoName}*`,
    '',
    'שלח *כן* לאישור, או כתוב שם אחר:',
  ].join('\n');
}

function handleLeadInvoiceName(from, msg, session) {
  if (msg === 'כן' || msg === 'אישור') {
    session.data.newLead.invoiceName = session.data.newLead.partnerA.name;
  } else {
    session.data.newLead.invoiceName = msg;
  }
  session.state = 'lead_notes';
  return '📝 הערות נוספות:\n_(שלח - לדילוג)_';
}

function handleLeadNotes(from, msg, session) {
  session.data.newLead.notes = msg === '-' ? '' : msg;
  session.state = 'lead_confirm';
  return formatLeadSummary(session.data.newLead);
}

function handleLeadConfirm(from, msg, session) {
  if (msg === '1') {
    const lead = db.addLead(session.data.newLead);
    resetSession(from);
    return [
      '✅ *הליד נוסף בהצלחה!*',
      '',
      `📋 מספר ליד: ${lead.id}`,
      `👤 ${lead.partnerA.name}`,
      '',
      mainMenu(),
    ].join('\n');
  }
  resetSession(from);
  return '❌ הליד בוטל.\n\n' + mainMenu();
}

// ── Lead List & Detail ──────────────────────────────────────────

function formatLeadsList(filter) {
  let leads;
  let title;
  if (filter === 'all') {
    leads = db.getAllLeads();
    title = 'כל הלידים';
  } else {
    leads = db.getLeadsByStatus(filter);
    const statusLabels = {
      new: 'לידים חדשים',
      proposal_sent: 'נשלחה הצעה',
      active: 'לידים פעילים',
      completed: 'הושלמו',
      cancelled: 'בוטלו',
    };
    title = statusLabels[filter] || filter;
  }

  if (leads.length === 0) {
    return `אין ${title} כרגע.\n\n_שלח 0 לחזרה_`;
  }

  const statusEmoji = {
    new: '🆕',
    proposal_sent: '📤',
    active: '🔄',
    completed: '✅',
    cancelled: '❌',
  };
  const finishLabels = { high: 'גבוהה', medium: 'בינונית', low: 'נמוכה' };

  const lines = [`📋 *${title}*`, '━━━━━━━━━━━━━━━', ''];
  leads.forEach((lead, i) => {
    const emoji = statusEmoji[lead.status] || '⚪';
    lines.push(`*${i + 1}.* ${emoji} ${lead.partnerA.name} (${lead.id})`);
    if (lead.partnerB && lead.partnerB.name) {
      lines.push(`   👥 ו-${lead.partnerB.name}`);
    }
    lines.push(`   🎨 פינישים: ${finishLabels[lead.finishLevel] || lead.finishLevel}`);
    lines.push(`   📅 ${lead.createdAt}`);
    lines.push('');
  });
  lines.push('_שלח מספר ליד לצפייה בפרטים, או 0 לחזרה_');
  return lines.join('\n');
}

function handleLeadViewList(from, msg, session) {
  const filter = session.data.leadFilter || 'all';
  let leads;
  if (filter === 'all') {
    leads = db.getAllLeads();
  } else {
    leads = db.getLeadsByStatus(filter);
  }
  const idx = parseInt(msg) - 1;
  if (isNaN(idx) || idx < 0 || idx >= leads.length) {
    return 'בחירה לא תקינה. שלח מספר ליד.';
  }
  session.data.selectedLead = leads[idx];
  session.state = 'lead_detail';
  return formatLeadDetail(leads[idx]);
}

function formatLeadDetail(lead) {
  const finishLabels = { high: 'גבוהה', medium: 'בינונית', low: 'נמוכה' };
  const sourceLabels = {
    whatsapp: 'וואטסאפ',
    email: 'אימייל',
    phone: 'טלפון',
    website: 'אתר',
    referral: 'המלצה',
    other: 'אחר',
  };
  const statusLabels = {
    new: 'חדש',
    proposal_sent: 'נשלחה הצעה',
    active: 'פעיל',
    completed: 'הושלם',
    cancelled: 'בוטל',
  };

  function partnerLabel(val) {
    if (val === 'A') return lead.partnerA.name;
    if (val === 'B') return lead.partnerB?.name || 'בן/בת זוג ב';
    return 'שניהם';
  }

  const addr = lead.address || {};
  const addressParts = [addr.street, addr.houseNumber, addr.entrance ? `כניסה ${addr.entrance}` : '', addr.apartment ? `דירה ${addr.apartment}` : '', addr.floor ? `קומה ${addr.floor}` : '', addr.city].filter(Boolean);

  const lines = [
    `👥 *ליד: ${lead.partnerA.name}* (${lead.id})`,
    '━━━━━━━━━━━━━━━',
    '',
    `📊 סטטוס: ${statusLabels[lead.status] || lead.status}`,
    '',
    '*בן/בת זוג א:*',
    `   👤 ${lead.partnerA.name}`,
    `   📱 ${lead.partnerA.phone}`,
  ];

  if (lead.partnerA.email) lines.push(`   📧 ${lead.partnerA.email}`);

  if (lead.partnerB && lead.partnerB.name) {
    lines.push('', '*בן/בת זוג ב:*');
    lines.push(`   👤 ${lead.partnerB.name}`);
    if (lead.partnerB.phone) lines.push(`   📱 ${lead.partnerB.phone}`);
    if (lead.partnerB.email) lines.push(`   📧 ${lead.partnerB.email}`);

    lines.push('', '*דינמיקת זוג:*');
    lines.push(`   ⚡ דומיננטי: ${partnerLabel(lead.dominantPartner)}`);
    lines.push(`   🎯 מחליט: ${partnerLabel(lead.decisionMaker)}`);
    lines.push(`   💰 אחראי כסף: ${partnerLabel(lead.moneyManager)}`);
    lines.push(`   🧘 יציב: ${partnerLabel(lead.stablePartner)}`);
  }

  lines.push('', '*עדיפויות:*');
  if (lead.priorities) {
    lines.push(`   ⚡ מהירות: ${'⭐'.repeat(lead.priorities.speed || 0)}`);
    lines.push(`   🧹 ניקיון: ${'⭐'.repeat(lead.priorities.cleanliness || 0)}`);
  }

  lines.push(`   🏠 מי גר: ${lead.whoLivesInApartment || '-'}`);
  lines.push(`   🎨 פינישים: ${finishLabels[lead.finishLevel] || '-'}`);

  if (addressParts.length > 0) {
    lines.push('', `📍 כתובת: ${addressParts.join(', ')}`);
  }

  lines.push(`📞 מקור פנייה: ${sourceLabels[lead.contactSource] || lead.contactSource || '-'}`);
  if (lead.contactTime) {
    const ct = new Date(lead.contactTime);
    lines.push(`🕐 זמן פנייה: ${ct.toLocaleDateString('he-IL')} ${ct.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}`);
  }
  lines.push(`🧾 שם לחשבונית: ${lead.invoiceName || '-'}`);

  if (lead.notes) lines.push('', `📝 הערות: ${lead.notes}`);

  if (lead.proposalSent) {
    lines.push('', `📤 הצעה נשלחה: ${lead.proposalDate}`);
  }

  if (lead.followUps && lead.followUps.length > 0) {
    lines.push('', '*היסטוריית פולו-אפ:*');
    lead.followUps.forEach((fu) => {
      const icon = fu.done ? '✅' : '⬜';
      lines.push(`   ${icon} ${fu.date}: ${fu.note}`);
    });
  }

  lines.push(
    '',
    '━━━━━━━━━━━━━━━',
    '1️⃣  שליחת הצעה (סימון)',
    '2️⃣  הוספת פולו-אפ',
    '3️⃣  שינוי סטטוס',
    '4️⃣  יצירת הזמנת עבודה',
    '',
    '_0 - חזרה לתפריט_'
  );

  return lines.join('\n');
}

function handleLeadDetail(from, msg, session) {
  switch (msg) {
    case '1': {
      const lead = db.markProposalSent(session.data.selectedLead.id);
      if (!lead) return 'שגיאה בעדכון.\n\n' + mainMenu();
      resetSession(from);
      return [
        '✅ *הצעה סומנה כנשלחה!*',
        '',
        `📋 ליד: ${lead.partnerA.name}`,
        `📅 תאריך: ${lead.proposalDate}`,
        '',
        '📌 תזכורת לפולו-אפ תירשם.',
        '',
        mainMenu(),
      ].join('\n');
    }
    case '2':
      session.state = 'lead_follow_up_note';
      return '📝 כתוב הערת פולו-אפ:';
    case '3':
      session.state = 'lead_change_status';
      return [
        '📊 *שינוי סטטוס:*',
        '',
        '1️⃣  חדש',
        '2️⃣  נשלחה הצעה',
        '3️⃣  פעיל',
        '4️⃣  הושלם',
        '5️⃣  בוטל',
      ].join('\n');
    case '4': {
      session.state = 'wo_title';
      session.data.newWO = { leadId: session.data.selectedLead.id, jobId: '' };
      return [
        '📋 *יצירת הזמנת עבודה*',
        `לליד: ${session.data.selectedLead.partnerA.name}`,
        '',
        'מה כותרת העבודה?',
      ].join('\n');
    }
    default:
      return 'בחר 1-4 או 0 לחזרה';
  }
}

function handleLeadFollowUpNote(from, msg, session) {
  const lead = db.addFollowUp(session.data.selectedLead.id, msg);
  if (!lead) return 'שגיאה.\n\n' + mainMenu();
  resetSession(from);
  return [
    '✅ *פולו-אפ נוסף!*',
    '',
    `📋 ליד: ${lead.partnerA.name}`,
    `📝 ${msg}`,
    '',
    mainMenu(),
  ].join('\n');
}

function handleLeadChangeStatus(from, msg, session) {
  const statuses = {
    '1': 'new',
    '2': 'proposal_sent',
    '3': 'active',
    '4': 'completed',
    '5': 'cancelled',
  };
  if (!statuses[msg]) return 'בחר 1-5';
  const lead = db.updateLeadStatus(session.data.selectedLead.id, statuses[msg]);
  if (!lead) return 'שגיאה.\n\n' + mainMenu();
  const statusLabels = {
    new: 'חדש',
    proposal_sent: 'נשלחה הצעה',
    active: 'פעיל',
    completed: 'הושלם',
    cancelled: 'בוטל',
  };
  resetSession(from);
  return [
    '✅ *הסטטוס עודכן!*',
    '',
    `📋 ליד: ${lead.partnerA.name}`,
    `📊 סטטוס: ${statusLabels[statuses[msg]]}`,
    '',
    mainMenu(),
  ].join('\n');
}

// ── Lead Summary (before confirm) ───────────────────────────────

function formatLeadSummary(lead) {
  const finishLabels = { high: 'גבוהה', medium: 'בינונית', low: 'נמוכה' };
  const sourceLabels = {
    whatsapp: 'וואטסאפ',
    email: 'אימייל',
    phone: 'טלפון',
    website: 'אתר',
    referral: 'המלצה',
    other: 'אחר',
  };

  function partnerLabel(val) {
    if (val === 'A') return lead.partnerA.name;
    if (val === 'B') return lead.partnerB?.name || 'בן/בת זוג ב';
    return 'שניהם';
  }

  const addr = lead.address || {};
  const addressParts = [addr.street, addr.houseNumber, addr.entrance ? `כניסה ${addr.entrance}` : '', addr.apartment ? `דירה ${addr.apartment}` : '', addr.floor ? `קומה ${addr.floor}` : '', addr.city].filter(Boolean);

  const lines = [
    '📋 *סיכום ליד:*',
    '━━━━━━━━━━━━━━━',
    '',
    `👤 א: ${lead.partnerA.name} | ${lead.partnerA.phone}`,
  ];

  if (lead.partnerB && lead.partnerB.name) {
    lines.push(`👤 ב: ${lead.partnerB.name} | ${lead.partnerB.phone || '-'}`);
    lines.push('');
    lines.push(`⚡ דומיננטי: ${partnerLabel(lead.dominantPartner)}`);
    lines.push(`🎯 מחליט: ${partnerLabel(lead.decisionMaker)}`);
    lines.push(`💰 אחראי כסף: ${partnerLabel(lead.moneyManager)}`);
    lines.push(`🧘 יציב: ${partnerLabel(lead.stablePartner)}`);
  }

  lines.push('');
  lines.push(`⚡ מהירות: ${'⭐'.repeat(lead.priorities?.speed || 0)}`);
  lines.push(`🧹 ניקיון: ${'⭐'.repeat(lead.priorities?.cleanliness || 0)}`);
  lines.push(`🏠 מי גר: ${lead.whoLivesInApartment || '-'}`);
  lines.push(`🎨 פינישים: ${finishLabels[lead.finishLevel] || '-'}`);

  if (addressParts.length > 0) {
    lines.push(`📍 כתובת: ${addressParts.join(', ')}`);
  }

  lines.push(`📞 מקור: ${sourceLabels[lead.contactSource] || '-'}`);
  lines.push(`🧾 חשבונית: ${lead.invoiceName || '-'}`);

  if (lead.notes) lines.push(`📝 הערות: ${lead.notes}`);

  lines.push(
    '',
    '━━━━━━━━━━━━━━━',
    '1️⃣  אישור ושמירה',
    '2️⃣  ביטול'
  );

  return lines.join('\n');
}

// ── Work Orders ─────────────────────────────────────────────────

function workOrderJobList() {
  const jobs = db.getAllJobs();
  if (jobs.length === 0) {
    return 'אין עבודות זמינות.\n\n' + mainMenu();
  }
  const lines = ['📋 *הזמנת עבודה - בחר עבודה:*', ''];
  jobs.forEach((job, i) => {
    lines.push(`*${i + 1}.* ${job.title} (${job.id})`);
    lines.push(`   👤 ${job.client}`);
    lines.push('');
  });
  lines.push('_שלח מספר או 0 לחזרה_');
  return lines.join('\n');
}

function handleWOSelectJob(from, msg, session) {
  const jobs = db.getAllJobs();
  const idx = parseInt(msg) - 1;
  if (isNaN(idx) || idx < 0 || idx >= jobs.length) {
    return 'בחירה לא תקינה.';
  }
  session.data.newWO = { jobId: jobs[idx].id, leadId: '' };
  session.data.selectedWOJob = jobs[idx];
  session.state = 'wo_title';
  return [
    `📋 *הזמנת עבודה עבור: ${jobs[idx].title}*`,
    '',
    'מה כותרת ההזמנה?',
  ].join('\n');
}

function handleWOTitle(from, msg, session) {
  session.data.newWO.title = msg;
  session.state = 'wo_description';
  return '📝 תיאור העבודה:';
}

function handleWODescription(from, msg, session) {
  session.data.newWO.description = msg;
  session.state = 'wo_items';
  return [
    '📋 *פריטי עבודה*',
    '',
    'כתוב את סעיפי העבודה, כל סעיף בשורה חדשה.',
    '',
    'דוגמה:',
    'פירוק ישן',
    'אינסטלציה',
    'חשמל',
    'התקנה',
    '',
    '_(שלח - לדילוג)_',
  ].join('\n');
}

function handleWOItems(from, msg, session) {
  if (msg === '-') {
    session.data.newWO.items = [];
  } else {
    session.data.newWO.items = msg
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((desc) => ({ description: desc, done: false }));
  }
  session.state = 'wo_confirm';

  const lines = [
    '📋 *סיכום הזמנת עבודה:*',
    '━━━━━━━━━━━━━━━',
    `📌 כותרת: ${session.data.newWO.title}`,
    `📝 תיאור: ${session.data.newWO.description}`,
  ];

  if (session.data.newWO.items.length > 0) {
    lines.push('', '*סעיפים:*');
    session.data.newWO.items.forEach((item, i) => {
      lines.push(`   ${i + 1}. ${item.description}`);
    });
  }

  lines.push('', '━━━━━━━━━━━━━━━', '1️⃣  אישור ושמירה', '2️⃣  ביטול');

  return lines.join('\n');
}

function handleWOConfirm(from, msg, session) {
  if (msg === '1') {
    const wo = db.addWorkOrder(session.data.newWO);
    resetSession(from);
    return [
      '✅ *הזמנת עבודה נוצרה!*',
      '',
      `📋 מספר: ${wo.id}`,
      `📌 ${wo.title}`,
      '',
      mainMenu(),
    ].join('\n');
  }
  resetSession(from);
  return '❌ הזמנת העבודה בוטלה.\n\n' + mainMenu();
}

// ── Notifications ───────────────────────────────────────────────

function notificationsMenu() {
  const unread = db.getUnreadNotifications();
  const all = db.getNotifications();

  if (all.length === 0) {
    return 'אין התראות.\n\n_0 - חזרה לתפריט ראשי_';
  }

  const lines = ['🔔 *התראות*', '━━━━━━━━━━━━━━━', ''];

  if (unread.length > 0) {
    lines.push(`*${unread.length} התראות שלא נקראו:*`, '');
    unread.forEach((n, i) => {
      const typeEmoji = n.type === 'proposal_sent' ? '📤' : n.type === 'follow_up' ? '📝' : '🔔';
      const date = new Date(n.date);
      lines.push(`*${i + 1}.* ${typeEmoji} ${n.message}`);
      lines.push(`   🕐 ${date.toLocaleDateString('he-IL')} ${date.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}`);
      lines.push('');
    });
  } else {
    lines.push('אין התראות חדשות.', '');
  }

  const recent = all.slice(-5).reverse();
  if (recent.length > 0) {
    lines.push('*אחרונות:*');
    recent.forEach((n) => {
      const icon = n.read ? '✅' : '🆕';
      lines.push(`   ${icon} ${n.message}`);
    });
  }

  lines.push('', '1️⃣  סמן הכל כנקרא', '', '_0 - חזרה לתפריט ראשי_');

  return lines.join('\n');
}

function handleNotificationsMenu(from, msg, session) {
  if (msg === '1') {
    const unread = db.getUnreadNotifications();
    unread.forEach((n) => db.markNotificationRead(n.id));
    resetSession(from);
    return '✅ כל ההתראות סומנו כנקראו.\n\n' + mainMenu();
  }
  return 'בחר 1 או 0 לחזרה';
}

// ── Helpers ──────────────────────────────────────────────────────

function allJobsList() {
  const jobs = db.getAllJobs();
  return formatJobList('📋 כל העבודות', jobs) + '\n\n' + mainMenu();
}

function formatJobList(title, jobs) {
  const statusEmoji = { open: '🟢', in_progress: '🔄', completed: '✅' };
  const statusLabel = { open: 'פתוחה', in_progress: 'בתהליך', completed: 'הושלמה' };
  const categories = db.getCategories();

  const lines = [`*${title}*`, '━━━━━━━━━━━━━━━', ''];
  jobs.forEach((job) => {
    lines.push(`${statusEmoji[job.status] || '⚪'} *${job.title}* (${job.id})`);
    lines.push(`   👤 לקוח: ${job.client}`);
    lines.push(`   📂 ${categories[job.category] || job.category}`);
    lines.push(`   💰 תקציב: ₪${job.budget.toLocaleString()}`);
    lines.push(`   📍 ${job.location}`);
    lines.push(`   📊 סטטוס: ${statusLabel[job.status] || job.status}`);
    lines.push(`   📅 דדליין: ${job.deadline}`);
    lines.push('');
  });
  return lines.join('\n');
}

function formatProjectDetail(project) {
  const lines = [
    `📌 *${project.title}*`,
    '━━━━━━━━━━━━━━━',
    `👤 פרילנסר: ${project.freelancer}`,
    `${buildProgressBar(project.progress)} ${project.progress}%`,
    '',
    '*אבני דרך:*',
  ];
  project.milestones.forEach((m) => {
    const icon = m.status === 'completed' ? '✅' : m.status === 'in_progress' ? '🔄' : '⬜';
    lines.push(`  ${icon} ${m.name} (${m.dueDate})`);
  });
  lines.push('', '1️⃣  עדכון אחוז התקדמות', '2️⃣  סימון אבן דרך כהושלמה');
  return lines.join('\n');
}

function formatMilestoneSelection(project) {
  const pending = project.milestones.filter((m) => m.status !== 'completed');
  if (pending.length === 0) {
    return 'כל אבני הדרך הושלמו! 🎉';
  }
  const lines = ['בחר אבן דרך לסימון כהושלמה:', ''];
  pending.forEach((m, i) => {
    lines.push(`${i + 1}. ${m.name} (${m.dueDate})`);
  });
  return lines.join('\n');
}

function buildProgressBar(percent) {
  const filled = Math.round(percent / 10);
  const empty = 10 - filled;
  return '▓'.repeat(filled) + '░'.repeat(empty);
}

// ── Health check ─────────────────────────────────────────────────

app.get('/', (req, res) => {
  res.json({
    status: 'running',
    bot: 'WhatsApp Project Manager Bot',
    endpoints: { webhook: '/webhook' },
  });
});

// ── Start ────────────────────────────────────────────────────────

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`WhatsApp Bot running on port ${PORT}`);
  console.log(`Webhook URL: http://localhost:${PORT}/webhook`);
});
