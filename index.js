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
    default:
      resetSession(from);
      return mainMenu();
  }
}

// ── Main Menu ────────────────────────────────────────────────────

function mainMenu() {
  return [
    '🏠 *תפריט ראשי*',
    '━━━━━━━━━━━━━━━',
    '',
    '1️⃣  חיפוש עבודות',
    '2️⃣  הגשת הצעה',
    '3️⃣  עדכון סטטוס פרויקט',
    '4️⃣  דוחות ויעדים',
    '5️⃣  צפייה בכל העבודות',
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
    default:
      return 'לא הבנתי 🤔\nשלח מספר מ-1 עד 5\n\n' + mainMenu();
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
