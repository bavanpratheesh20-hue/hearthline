import { createContext, useContext, useEffect, useState } from 'react'

const en = {
  tagline: 'The warm heart of your care home, connected.',
  staffLogin: 'Staff login', seeFeatures: 'See features', features: 'Features', howItWorks: 'How it works',
  kicker: 'Care home operations, made simple',
  heroTitleA: 'The warm heart of your care home,', heroTitleB: 'connected.',
  heroSub: 'Hearthline links every carer, task and alert in one calm place. Know who needs what, who is doing it, and what needs attention today.',
  trust1: 'English and தமிழ்', trust2: 'AI-assisted reviews', trust3: 'Secure staff accounts',
  featTitle: 'Everything your team handles, in one place',
  featLead: 'Built for busy care staff: big clear text, simple steps, and colours that tell you at a glance what is fine and what is urgent.',
  f1t: 'Resident records', f1d: 'Profiles, care needs and history for every resident.',
  f2t: 'Tasks and deadlines', f2d: 'Assign, track and reassign care tasks so nothing slips.',
  f3t: 'AI incident and claim review', f3d: 'Report an incident or claim and get a clear AI summary, in English or Tamil.',
  f4t: 'Compliance alerts', f4d: 'See overdue checks before they become problems.',
  f5t: 'Smart reports', f5d: 'One-click AI summary of your care home for managers.',
  s1t: '1. Log in', s1d: 'Each carer and admin signs in with their own account.',
  s2t: '2. See your day', s2d: 'Tasks, residents and alerts wait on one dashboard.',
  s3t: '3. Act and record', s3d: 'Complete tasks, report incidents and file claims in a few taps.',
  ready: 'Ready to start your shift?', readySub: 'Sign in with the staff account your care home gave you.',
  footer: 'Care home operations',

  welcomeBack: 'Welcome back', loginSub: 'Sign in to your Hearthline staff account.',
  email: 'Email', password: 'Password', signIn: 'Sign in', signingIn: 'Signing in…',
  badLogin: 'Email or password is not correct.', demoAccounts: 'Demo accounts', backHome: '← Back to home',

  dashboard: 'Dashboard', residents: 'Residents', tasks: 'Tasks', incidents: 'Incidents', claims: 'Claims',
  compliance: 'Compliance', reports: 'Reports', logout: 'Log out',
  goodMorning: 'Good morning', goodAfternoon: 'Good afternoon', goodEvening: 'Good evening',
  totalResidents: 'Residents', totalIncidents: 'Incidents', totalClaims: 'Claims',
  pendingTasks: 'Pending tasks', overdueTasks: 'Overdue tasks', complianceIssues: 'Compliance issues',
  aiSummary: 'AI summary', myTasks: 'My tasks', openTasks: 'Open tasks', quickActions: 'Quick actions',
  noTasks: 'No tasks right now.', viewAll: 'View all', overdueAlert: 'compliance items overdue', allClear: 'All compliance checks are up to date.',

  loading: 'Loading…', retry: 'Try again', error: 'Something went wrong. Please try again.',
  networkError: 'Cannot reach the server. Check your internet and try again.',
  save: 'Save', saving: 'Saving…', cancel: 'Cancel', submit: 'Submit', close: 'Close', refresh: 'Refresh', saved: 'Saved',
  search: 'Search…', optional: 'optional', required: 'Required',

  addResident: 'Add resident', fullName: 'Full name', age: 'Age', gender: 'Gender', male: 'Male', female: 'Female', other: 'Other',
  emergencyContact: 'Emergency contact', admissionDate: 'Admission date', medicalConditions: 'Medical conditions',
  allergies: 'Known allergies', medication: 'Medication details', careNeeds: 'Care requirements', notes: 'Additional notes',
  noResidents: 'No residents yet.', residentId: 'Resident ID', years: 'yrs', details: 'Details', residentAdded: 'Resident added.',

  addTask: 'New task', taskTitle: 'Task', description: 'Description', priority: 'Priority', high: 'High', medium: 'Medium', low: 'Low',
  dueDate: 'Due date', dueTime: 'Due time', assignTo: 'Assign to', resident: 'Resident', status: 'Status',
  pending: 'Pending', inProgress: 'In progress', completed: 'Completed', markDone: 'Mark done', start: 'Start',
  reassign: 'Reassign', newWorker: 'New staff member', reason: 'Reason', showTasksFor: 'Show tasks for',
  taskAdded: 'Task created.', taskUpdated: 'Task updated.', reassigned: 'Task reassigned.', overdue: 'Overdue', due: 'Due',

  reportIncident: 'Report an incident', incidentSub: 'Fill in what happened. AI will check the report and suggest follow-ups.',
  date: 'Date', time: 'Time', category: 'Category', location: 'Location', whatHappened: 'What happened',
  reportedBy: 'Reported by', witnesses: 'Witnesses', immediateActions: 'Immediate actions taken', impact: 'Observed impact',
  fall: 'Fall', medicationErr: 'Medication', behaviour: 'Behaviour', injury: 'Injury', illness: 'Illness', otherCat: 'Other',
  aiBusy: 'The AI was busy, so there is no review this time. Your record is saved. Please do not send it again.', aiReview: 'AI review', aiMissing: 'Missing information', aiIssues: 'Possible risks', aiTasks: 'Suggested follow-ups', aiRecommendation: 'Recommendation', submitting: 'Submitting and reviewing…', aiNote: 'AI suggestions are a help, not a medical decision.',

  fileClaim: 'File a claim', claimSub: 'Enter the expense. AI will check whether anything is missing.',
  claimDate: 'Claim date', claimCategory: 'Category', amount: 'Amount (₹)',
  medicine: 'Medicine', doctor: 'Doctor visit', hospital: 'Hospital', equipment: 'Equipment', transport: 'Transport',

  complianceTitle: 'Overdue compliance items', complianceSub: 'Checks and reviews that are past their due date.', noCompliance: 'Nothing is overdue. Great work!',
  reportsTitle: 'Care home report', reportsSub: 'A live summary of your care home, written by AI.', generate: 'Generate report', generating: 'Writing report…',
  adminOnly: 'Only admins can see this page.',
}

const ta = {
  tagline: 'உங்கள் பராமரிப்பு இல்லத்தின் அன்பான இதயம், இணைக்கப்பட்டது.',
  staffLogin: 'பணியாளர் உள்நுழைவு', seeFeatures: 'அம்சங்களைப் பார்க்க', features: 'அம்சங்கள்', howItWorks: 'எப்படி வேலை செய்கிறது',
  kicker: 'பராமரிப்பு இல்ல நிர்வாகம், எளிதாக',
  heroTitleA: 'உங்கள் பராமரிப்பு இல்லத்தின் அன்பான இதயம்,', heroTitleB: 'இணைக்கப்பட்டது.',
  heroSub: 'ஒவ்வொரு பராமரிப்பாளர், பணி மற்றும் எச்சரிக்கையையும் Hearthline ஒரே இடத்தில் இணைக்கிறது. யாருக்கு என்ன தேவை, யார் செய்கிறார்கள், இன்று எதைக் கவனிக்க வேண்டும் என்பதை அறியுங்கள்.',
  trust1: 'English மற்றும் தமிழ்', trust2: 'AI உதவியுடன் மதிப்பாய்வு', trust3: 'பாதுகாப்பான கணக்குகள்',
  featTitle: 'உங்கள் குழுவின் அனைத்து வேலைகளும், ஒரே இடத்தில்',
  featLead: 'பரபரப்பான பராமரிப்புப் பணியாளர்களுக்காக: பெரிய தெளிவான எழுத்து, எளிய படிகள், எது சரி எது அவசரம் என்று காட்டும் வண்ணங்கள்.',
  f1t: 'குடியிருப்பாளர் பதிவுகள்', f1d: 'ஒவ்வொருவரின் விவரம், பராமரிப்புத் தேவைகள் மற்றும் வரலாறு.',
  f2t: 'பணிகள் மற்றும் காலக்கெடு', f2d: 'பணிகளை ஒதுக்கவும், கண்காணிக்கவும், மாற்றி ஒதுக்கவும்.',
  f3t: 'AI சம்பவ & கோரிக்கை மதிப்பாய்வு', f3d: 'சம்பவம் அல்லது கோரிக்கையைப் பதிவு செய்து AI சுருக்கம் பெறுங்கள்.',
  f4t: 'இணக்க எச்சரிக்கைகள்', f4d: 'காலம் கடந்த சோதனைகளை முன்கூட்டியே பாருங்கள்.',
  f5t: 'ஸ்மார்ட் அறிக்கைகள்', f5d: 'மேலாளர்களுக்கு ஒரே கிளிக்கில் AI சுருக்கம்.',
  s1t: '1. உள்நுழையுங்கள்', s1d: 'ஒவ்வொருவரும் தங்கள் சொந்தக் கணக்கில் உள்நுழைவர்.',
  s2t: '2. உங்கள் நாளைப் பாருங்கள்', s2d: 'பணிகள், குடியிருப்பாளர்கள், எச்சரிக்கைகள் ஒரே திரையில்.',
  s3t: '3. செயல்பட்டு பதிவு செய்யுங்கள்', s3d: 'சில தட்டல்களில் பணிகளை முடித்து, சம்பவங்களைப் பதிவு செய்யுங்கள்.',
  ready: 'உங்கள் பணியைத் தொடங்கத் தயாரா?', readySub: 'உங்கள் இல்லம் வழங்கிய கணக்கில் உள்நுழையுங்கள்.',
  footer: 'பராமரிப்பு இல்ல நிர்வாகம்',

  welcomeBack: 'மீண்டும் வருக', loginSub: 'உங்கள் Hearthline கணக்கில் உள்நுழையுங்கள்.',
  email: 'மின்னஞ்சல்', password: 'கடவுச்சொல்', signIn: 'உள்நுழை', signingIn: 'உள்நுழைகிறது…',
  badLogin: 'மின்னஞ்சல் அல்லது கடவுச்சொல் தவறு.', demoAccounts: 'டெமோ கணக்குகள்', backHome: '← முகப்புக்குத் திரும்பு',

  dashboard: 'முகப்புப் பலகை', residents: 'குடியிருப்பாளர்கள்', tasks: 'பணிகள்', incidents: 'சம்பவங்கள்', claims: 'கோரிக்கைகள்',
  compliance: 'இணக்கம்', reports: 'அறிக்கைகள்', logout: 'வெளியேறு',
  goodMorning: 'காலை வணக்கம்', goodAfternoon: 'மதிய வணக்கம்', goodEvening: 'மாலை வணக்கம்',
  totalResidents: 'குடியிருப்பாளர்கள்', totalIncidents: 'சம்பவங்கள்', totalClaims: 'கோரிக்கைகள்',
  pendingTasks: 'நிலுவைப் பணிகள்', overdueTasks: 'தாமதமான பணிகள்', complianceIssues: 'இணக்கச் சிக்கல்கள்',
  aiSummary: 'AI சுருக்கம்', myTasks: 'என் பணிகள்', openTasks: 'திறந்த பணிகள்', quickActions: 'விரைவுச் செயல்கள்',
  noTasks: 'இப்போது பணிகள் இல்லை.', viewAll: 'அனைத்தும்', overdueAlert: 'இணக்க உருப்படிகள் தாமதம்', allClear: 'அனைத்து இணக்கச் சோதனைகளும் சரியாக உள்ளன.',

  loading: 'ஏற்றுகிறது…', retry: 'மீண்டும் முயல்க', error: 'ஏதோ தவறு நடந்தது. மீண்டும் முயலவும்.',
  networkError: 'சர்வரை அடைய முடியவில்லை. இணையத்தைச் சரிபார்க்கவும்.',
  save: 'சேமி', saving: 'சேமிக்கிறது…', cancel: 'ரத்து', submit: 'சமர்ப்பி', close: 'மூடு', refresh: 'புதுப்பி', saved: 'சேமிக்கப்பட்டது',
  search: 'தேடு…', optional: 'விருப்பம்', required: 'தேவை',

  addResident: 'குடியிருப்பாளரைச் சேர்', fullName: 'முழுப் பெயர்', age: 'வயது', gender: 'பாலினம்', male: 'ஆண்', female: 'பெண்', other: 'மற்றவை',
  emergencyContact: 'அவசரத் தொடர்பு', admissionDate: 'சேர்க்கை தேதி', medicalConditions: 'மருத்துவ நிலைகள்',
  allergies: 'ஒவ்வாமைகள்', medication: 'மருந்து விவரங்கள்', careNeeds: 'பராமரிப்புத் தேவைகள்', notes: 'கூடுதல் குறிப்புகள்',
  noResidents: 'இன்னும் குடியிருப்பாளர்கள் இல்லை.', residentId: 'குடியிருப்பாளர் எண்', years: 'வயது', details: 'விவரங்கள்', residentAdded: 'குடியிருப்பாளர் சேர்க்கப்பட்டார்.',

  addTask: 'புதிய பணி', taskTitle: 'பணி', description: 'விவரம்', priority: 'முன்னுரிமை', high: 'அதிகம்', medium: 'நடுத்தரம்', low: 'குறைவு',
  dueDate: 'கடைசி தேதி', dueTime: 'நேரம்', assignTo: 'ஒதுக்கு', resident: 'குடியிருப்பாளர்', status: 'நிலை',
  pending: 'நிலுவையில்', inProgress: 'நடைபெறுகிறது', completed: 'முடிந்தது', markDone: 'முடிந்ததாகக் குறி', start: 'தொடங்கு',
  reassign: 'மாற்றி ஒதுக்கு', newWorker: 'புதிய பணியாளர்', reason: 'காரணம்', showTasksFor: 'யாருடைய பணிகள்',
  taskAdded: 'பணி உருவாக்கப்பட்டது.', taskUpdated: 'பணி புதுப்பிக்கப்பட்டது.', reassigned: 'பணி மாற்றி ஒதுக்கப்பட்டது.', overdue: 'தாமதம்', due: 'கெடு',

  reportIncident: 'சம்பவத்தைப் பதிவு செய்', incidentSub: 'என்ன நடந்தது என்று நிரப்புங்கள். AI சரிபார்த்து அடுத்த படிகளைப் பரிந்துரைக்கும்.',
  date: 'தேதி', time: 'நேரம்', category: 'வகை', location: 'இடம்', whatHappened: 'என்ன நடந்தது',
  reportedBy: 'பதிவு செய்தவர்', witnesses: 'சாட்சிகள்', immediateActions: 'உடனடி நடவடிக்கைகள்', impact: 'கண்ட பாதிப்பு',
  fall: 'விழுதல்', medicationErr: 'மருந்து', behaviour: 'நடத்தை', injury: 'காயம்', illness: 'நோய்', otherCat: 'மற்றவை',
  aiBusy: 'AI இப்போது பிஸியாக உள்ளது, அதனால் மதிப்பாய்வு இல்லை. உங்கள் பதிவு சேமிக்கப்பட்டது. மீண்டும் அனுப்ப வேண்டாம்.', aiReview: 'AI மதிப்பாய்வு', aiMissing: 'விடுபட்ட தகவல்', aiIssues: 'சாத்தியமான அபாயங்கள்', aiTasks: 'பரிந்துரைக்கப்பட்ட அடுத்த படிகள்', aiRecommendation: 'பரிந்துரை', submitting: 'சமர்ப்பித்து மதிப்பாய்வு செய்கிறது…', aiNote: 'AI பரிந்துரைகள் உதவிக்கு மட்டுமே; மருத்துவ முடிவு அல்ல.',

  fileClaim: 'கோரிக்கை பதிவு', claimSub: 'செலவை உள்ளிடுங்கள். ஏதாவது விடுபட்டுள்ளதா என AI சரிபார்க்கும்.',
  claimDate: 'கோரிக்கை தேதி', claimCategory: 'வகை', amount: 'தொகை (₹)',
  medicine: 'மருந்து', doctor: 'மருத்துவர் வருகை', hospital: 'மருத்துவமனை', equipment: 'உபகரணம்', transport: 'போக்குவரத்து',

  complianceTitle: 'தாமதமான இணக்க உருப்படிகள்', complianceSub: 'கெடு கடந்த சோதனைகள் மற்றும் மதிப்பாய்வுகள்.', noCompliance: 'எதுவும் தாமதமில்லை. அருமை!',
  reportsTitle: 'இல்ல அறிக்கை', reportsSub: 'AI எழுதிய உங்கள் இல்லத்தின் நேரடிச் சுருக்கம்.', generate: 'அறிக்கை உருவாக்கு', generating: 'அறிக்கை எழுதுகிறது…',
  adminOnly: 'இந்தப் பக்கம் நிர்வாகிகளுக்கு மட்டும்.',
}

// Added in the redesign.
Object.assign(en, {
  openTasksTile: 'Open tasks', incidentsLogged: 'Incidents logged', alerts: 'Alerts', claimsFiled: 'Claims filed',
  homeAtGlance: 'Your home at a glance', liveNow: 'Live',
  readInTamil: 'Read in தமிழ்', readInEnglish: 'Read in English', aiNoteCard: 'A note from your AI assistant',
  taskProgress: 'Task progress', tasksThisWeek: 'Tasks this week', doneLabel: 'Done', openLabel: 'Open',
  chartTableView: 'Show as table', chartHint: 'Counted from the tasks of all staff, by due date.',
  incidentChartSoon: 'Incident trends will appear once the backend can list past incidents.',
  riskHigh: 'High attention', riskMed: 'Watch', riskLow: 'Steady', riskGuide: 'Colour guide (estimated from the record)',
  careTimeline: 'Care timeline', admitted: 'Admitted to the home', taskDue: 'Task due', taskDone: 'Task completed',
  incidentLogged: 'Incident reported', claimLogged: 'Claim filed', fromThisDevice: 'recorded on this device',
  timelineEmpty: 'Nothing on the timeline yet.', timelineNote: 'Incidents and claims show here once filed from this app.', profile: 'Profile',
  myShift: 'My shift', shiftProgress: 'done today', todayAndOverdue: 'Today and overdue', upcoming: 'Coming up',
  allDoneTitle: 'All done for today!', allDoneSub: 'Every task is finished. Thank you for the care you gave today.',
  noTasksShift: 'No tasks for you yet.',
  sos: 'SOS', sosTitle: 'Emergency alert', sosPreview: 'Preview', sosType: 'What is happening?',
  sosMedical: 'Medical emergency', sosFall: 'Serious fall', sosFire: 'Fire or smoke', sosMissing: 'Resident missing',
  sosWhere: 'Where?', sosSend: 'Send alert to all staff', sosSentTitle: 'Alert ready',
  sosSentSub: 'In the full version this will ring every staff phone on shift. The emergency alerts feature is coming next.',
  themeDark: 'Dark', themeLight: 'Light', themeLabel: 'Theme',
  requiredNote: 'Fields marked * are required.', recordSaved: 'Saved', recordId: 'Record ID',
  receiptFor: 'Report for', amountTooBig: 'Please check the amount.',
  phoneHint: '10-digit mobile number', minChars: 'Please write at least a short sentence (15 characters).',
  noneIfNone: 'type "None" if none', impactHint: 'required for falls and injuries',
})
Object.assign(ta, {
  openTasksTile: 'திறந்த பணிகள்', incidentsLogged: 'பதிவான சம்பவங்கள்', alerts: 'எச்சரிக்கைகள்', claimsFiled: 'கோரிக்கைகள்',
  homeAtGlance: 'உங்கள் இல்லம் ஒரே பார்வையில்', liveNow: 'நேரலை',
  readInTamil: 'தமிழில் படிக்க', readInEnglish: 'Read in English', aiNoteCard: 'உங்கள் AI உதவியாளரின் குறிப்பு',
  taskProgress: 'பணி முன்னேற்றம்', tasksThisWeek: 'இந்த வாரப் பணிகள்', doneLabel: 'முடிந்தது', openLabel: 'நிலுவை',
  chartTableView: 'அட்டவணை', chartHint: 'அனைத்து ஊழியர்களின் பணிகள், கெடு தேதிப்படி.',
  incidentChartSoon: 'பழைய சம்பவங்களைப் பட்டியலிடும் வசதி வந்தவுடன் சம்பவப் போக்கு இங்கே தெரியும்.',
  riskHigh: 'அதிக கவனம்', riskMed: 'கவனிக்கவும்', riskLow: 'நிலையானது', riskGuide: 'வண்ண வழிகாட்டி (பதிவிலிருந்து மதிப்பீடு)',
  careTimeline: 'பராமரிப்பு காலவரிசை', admitted: 'இல்லத்தில் சேர்க்கப்பட்டார்', taskDue: 'பணி கெடு', taskDone: 'பணி முடிந்தது',
  incidentLogged: 'சம்பவம் பதிவு', claimLogged: 'கோரிக்கை பதிவு', fromThisDevice: 'இந்தச் சாதனத்தில் பதிவு',
  timelineEmpty: 'காலவரிசையில் இன்னும் எதுவும் இல்லை.', timelineNote: 'இந்தச் செயலியில் பதிவு செய்த சம்பவங்களும் கோரிக்கைகளும் இங்கே தெரியும்.', profile: 'விவரம்',
  myShift: 'என் பணிநேரம்', shiftProgress: 'இன்று முடிந்தது', todayAndOverdue: 'இன்றும் தாமதமானவையும்', upcoming: 'வரவிருப்பவை',
  allDoneTitle: 'இன்றைய பணிகள் அனைத்தும் முடிந்தன!', allDoneSub: 'எல்லாப் பணிகளும் முடிந்தன. இன்று நீங்கள் அளித்த அன்பான பராமரிப்புக்கு நன்றி.',
  noTasksShift: 'உங்களுக்கு இன்னும் பணிகள் இல்லை.',
  sos: 'SOS', sosTitle: 'அவசர எச்சரிக்கை', sosPreview: 'முன்னோட்டம்', sosType: 'என்ன நடக்கிறது?',
  sosMedical: 'மருத்துவ அவசரம்', sosFall: 'கடுமையான விழுதல்', sosFire: 'தீ அல்லது புகை', sosMissing: 'குடியிருப்பாளர் காணவில்லை',
  sosWhere: 'எங்கே?', sosSend: 'அனைத்து ஊழியர்களுக்கும் அனுப்பு', sosSentTitle: 'எச்சரிக்கை தயார்',
  sosSentSub: 'முழு பதிப்பில் இது பணியில் உள்ள அனைவரின் கைப்பேசியிலும் ஒலிக்கும். அவசர எச்சரிக்கை வசதி அடுத்து வருகிறது.',
  themeDark: 'இருள்', themeLight: 'வெளிச்சம்', themeLabel: 'தோற்றம்',
  requiredNote: '* குறியிட்டவை கட்டாயம்.', recordSaved: 'சேமிக்கப்பட்டது', recordId: 'பதிவு எண்',
  receiptFor: 'யாருக்கான பதிவு', amountTooBig: 'தொகையைச் சரிபார்க்கவும்.',
  phoneHint: '10 இலக்க கைப்பேசி எண்', minChars: 'குறைந்தது ஒரு சிறு வாக்கியம் எழுதவும் (15 எழுத்துகள்).',
  noneIfNone: 'இல்லையெனில் "None" என்று எழுதவும்', impactHint: 'விழுதல், காயங்களுக்குக் கட்டாயம்',
})

Object.assign(en, {
  lpHeadA: 'The heartbeat of', lpHeadB: 'your care home.',
  lpSub: 'Hearthline keeps every resident, every carer and every task in one calm rhythm, with AI that checks the details and speaks Tamil too.',
  getStarted: 'Get started', seeDay: 'See a day with Hearthline',
  lpFeatKick: 'What it does', lpFeatTitle: 'Everything your team handles, in one rhythm',
  dayKick: 'A day at the care home', dayTitle: 'From the first medicine to the last check',
  d1t: '7:00 AM · Morning round', d1d: 'Anita opens her shift. Her checklist says “Give insulin to Lakshmi”. She taps it, and it turns green.',
  d2t: '2:00 PM · A small fall', d2d: 'Rajan slips in the dining hall. Anita reports it in under a minute, and the AI lists what is missing and what to do next.',
  d3t: '9:00 PM · All done', d3d: 'The admin sees every task finished and reads the AI summary of the day, in English or Tamil.',
  pInsulin: 'Give insulin to Lakshmi', pBp: 'BP check · Meena', pWalk: 'Evening walk · Rajan',
  pFall: 'Fall · Dining hall', pAiNext: 'Next: doctor review in 24h', pAiMissing: 'Missing: who saw it',
  pAllDone: 'All done for today', pSummary: 'A calm day. 12 tasks done, 1 fall reviewed.',
  numKick: 'In numbers', n1: 'tasks tracked in the demo home', n2: 'incident reviewed by AI in seconds', n3: 'languages, switch any time', n4: 'place for the whole team',
  tamilKick: 'Made for Tamil Nadu', tamilTitle: 'One tap, and the whole app speaks Tamil', tamilSub: 'Staff read the screen, and the AI replies, in the language they are most at ease with.',
  endTitle: 'Bring warmth to your care home', endSub: 'Sign in with the staff account your care home gave you.',
})
Object.assign(ta, {
  lpHeadA: 'உங்கள் பராமரிப்பு இல்லத்தின்', lpHeadB: 'இதயத்துடிப்பு.',
  lpSub: 'ஒவ்வொரு குடியிருப்பாளர், ஒவ்வொரு பராமரிப்பாளர், ஒவ்வொரு பணியும் ஒரே அமைதியான தாளத்தில். விவரங்களைச் சரிபார்க்கும், தமிழும் பேசும் AI உடன்.',
  getStarted: 'தொடங்குங்கள்', seeDay: 'Hearthline உடன் ஒரு நாள்',
  lpFeatKick: 'என்ன செய்கிறது', lpFeatTitle: 'உங்கள் குழுவின் அனைத்துப் பணிகளும், ஒரே தாளத்தில்',
  dayKick: 'பராமரிப்பு இல்லத்தில் ஒரு நாள்', dayTitle: 'முதல் மருந்திலிருந்து கடைசி சரிபார்ப்பு வரை',
  d1t: 'காலை 7:00 · காலைச் சுற்று', d1d: 'அனிதா தன் பணிநேரத்தைத் தொடங்குகிறார். “லக்ஷ்மிக்கு இன்சுலின்” என்ற பணியைத் தட்டுகிறார், அது பச்சையாகிறது.',
  d2t: 'மதியம் 2:00 · சிறு விழுதல்', d2d: 'சாப்பாட்டு அறையில் ராஜன் வழுக்கி விழுகிறார். அனிதா ஒரு நிமிடத்தில் பதிவு செய்கிறார்; AI விடுபட்டவற்றையும் அடுத்த படிகளையும் சொல்கிறது.',
  d3t: 'இரவு 9:00 · அனைத்தும் முடிந்தது', d3d: 'நிர்வாகி அனைத்துப் பணிகளும் முடிந்ததைக் காண்கிறார், அன்றைய AI சுருக்கத்தைத் தமிழில் படிக்கிறார்.',
  pInsulin: 'லக்ஷ்மிக்கு இன்சுலின்', pBp: 'இரத்த அழுத்தம் · மீனா', pWalk: 'மாலை நடை · ராஜன்',
  pFall: 'விழுதல் · சாப்பாட்டு அறை', pAiNext: 'அடுத்து: 24 மணிக்குள் மருத்துவர்', pAiMissing: 'விடுபட்டது: யார் பார்த்தார்',
  pAllDone: 'இன்றைய பணிகள் முடிந்தன', pSummary: 'அமைதியான நாள். 12 பணிகள், 1 விழுதல் ஆய்வு.',
  numKick: 'எண்களில்', n1: 'மாதிரி இல்லத்தில் கண்காணிக்கப்பட்ட பணிகள்', n2: 'நொடிகளில் AI ஆய்வு செய்த சம்பவம்', n3: 'மொழிகள், எப்போதும் மாற்றலாம்', n4: 'முழுக் குழுவுக்கும் ஒரே இடம்',
  tamilKick: 'தமிழ்நாட்டுக்காக', tamilTitle: 'ஒரு தட்டு, முழுச் செயலியும் தமிழில்', tamilSub: 'ஊழியர்கள் தங்களுக்கு எளிதான மொழியில் திரையையும் AI பதில்களையும் படிக்கலாம்.',
  endTitle: 'உங்கள் இல்லத்துக்கு அன்பைக் கொண்டு வாருங்கள்', endSub: 'உங்கள் இல்லம் வழங்கிய ஊழியர் கணக்கில் உள்நுழையவும்.',
})

Object.assign(en, {
  demoKick: 'See it think', demoTitle: 'Report an incident. Watch the AI review it.', demoSub: 'Pick a situation. The report fills itself in, and Hearthline\'s AI checks it in seconds: how urgent it is, what is missing, and what to do next.',
  sc_fall: 'A fall at night', sc_med: 'A missed medicine', sc_mood: 'A change in mood',
  aiThinking: 'AI is reviewing…', aiWaiting: 'Waiting for the report…', replay: 'Play again', seeDemo: 'Watch the AI at work',
})
Object.assign(ta, {
  demoKick: 'செயலில் பாருங்கள்', demoTitle: 'சம்பவத்தைப் பதிவு செய்யுங்கள். AI ஆய்வைப் பாருங்கள்.', demoSub: 'ஒரு சூழ்நிலையைத் தேர்ந்தெடுங்கள். பதிவு தானாக நிரம்பும்; AI நொடிகளில் அவசரம், விடுபட்டவை, அடுத்த படிகளைச் சொல்லும்.',
  sc_fall: 'இரவில் விழுதல்', sc_med: 'தவறிய மருந்து', sc_mood: 'மனநிலை மாற்றம்',
  aiThinking: 'AI ஆய்வு செய்கிறது…', aiWaiting: 'பதிவுக்காகக் காத்திருக்கிறது…', replay: 'மீண்டும் இயக்கு', seeDemo: 'AI செயல்படுவதைப் பாருங்கள்',
})
Object.assign(en, {
  needsAttention: 'Needs attention now', allCalm: 'Nothing needs you right now. Everything is on track.',
  overdueBy: 'overdue', highAttentionRes: 'High-attention resident', compItem: 'Compliance check overdue', open: 'Open', view: 'View',
  hintNeedWatch: 'need close attention', hintOverdue: 'overdue', hintClaims: 'claims filed', hintCompliance: 'compliance items', hintAllGood: 'all on track',
  staffOnShift: 'Staff on shift today', tasksLeft: 'left today', overloaded: 'Busy', free: 'All done', noShiftTasks: 'No tasks today',
  activity: 'Recent activity', activityEmpty: 'No activity yet today.', actCompleted: 'completed', actStarted: 'started', actDue: 'has due', actIncident: 'Incident reported', actClaim: 'Claim filed', actNote: 'Live from today\'s tasks, incidents and claims.',
})
Object.assign(ta, {
  needsAttention: 'இப்போது கவனம் தேவை', allCalm: 'இப்போது எதுவும் உங்களுக்காகக் காத்திருக்கவில்லை. அனைத்தும் சரியாக நடக்கிறது.',
  overdueBy: 'தாமதம்', highAttentionRes: 'அதிக கவனம் தேவைப்படும் குடியிருப்பாளர்', compItem: 'இணக்கச் சரிபார்ப்பு தாமதம்', open: 'திற', view: 'பார்',
  hintNeedWatch: 'பேருக்கு அதிக கவனம்', hintOverdue: 'தாமதம்', hintClaims: 'கோரிக்கைகள்', hintCompliance: 'இணக்க உருப்படிகள்', hintAllGood: 'அனைத்தும் சரி',
  staffOnShift: 'இன்று பணியில் உள்ளவர்கள்', tasksLeft: 'இன்று மீதம்', overloaded: 'பணிச்சுமை', free: 'முடிந்தது', noShiftTasks: 'இன்று பணிகள் இல்லை',
  activity: 'சமீபத்திய செயல்பாடு', activityEmpty: 'இன்று இன்னும் செயல்பாடு இல்லை.', actCompleted: 'முடித்தார்', actStarted: 'தொடங்கினார்', actDue: 'கெடு', actIncident: 'சம்பவம் பதிவு', actClaim: 'கோரிக்கை பதிவு', actNote: 'இன்றைய பணிகள், சம்பவங்கள், கோரிக்கைகளிலிருந்து நேரலை.',
})
Object.assign(en, { hintToday: 'today', actNote2: '' })
Object.assign(ta, { hintToday: 'இன்று' })
const dict = { en, ta }
export const LANGS = [['en', 'English', 'EN'], ['ta', 'தமிழ்', 'தமிழ்']]
export const locale = lang => (lang === 'ta' ? 'ta-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN')
// Pick the text for the current language from { en, ta, hi } (falls back to English).
export const pick = (lang, o) => o[lang] ?? o.en
const LangCtx = createContext(null)

export function LangProvider({ children }) {
  const [lang, setLang] = useState(() => (l => (dict[l] ? l : 'en'))(localStorage.getItem('hearthline.lang')))
  useEffect(() => {
    localStorage.setItem('hearthline.lang', lang)
    document.documentElement.lang = lang
  }, [lang])
  const t = key => dict[lang][key] ?? en[key] ?? key
  return <LangCtx.Provider value={{ lang, setLang, t }}>{children}</LangCtx.Provider>
}
export const useLang = () => useContext(LangCtx)
Object.assign(en, { shiftMorning: 'Morning shift', shiftEvening: 'Evening shift', shiftNight: 'Night shift', printToday: "Print today's summary",
  spotlight: 'Resident spotlight', handover: 'Shift handover', handoverFor: 'For the next caregiver', hoCarry: 'tasks carry over to the next shift', hoNoCarry: 'No tasks carry over. Everything due today is done.',
  hoInc: 'incidents today', hoNoInc: 'No incidents reported today.', hoWatch: 'Keep a close eye on', copyNote: 'Copy note', copied: 'Copied', hoLastShift: 'Last shift', hoForYou: 'Your residents, from the last shift',
  f_all: 'All', f_task: 'Tasks', f_incident: 'Incidents', f_claim: 'Claims', latestIncClm: 'Latest incidents & claims' })
Object.assign(ta, { shiftMorning: 'காலை ஷிப்ட்', shiftEvening: 'மாலை ஷிப்ட்', shiftNight: 'இரவு ஷிப்ட்', printToday: 'இன்றைய சுருக்கத்தை அச்சிடு',
  spotlight: 'குடியிருப்பாளர் கவனம்', handover: 'ஷிப்ட் ஒப்படைப்பு', handoverFor: 'அடுத்த பராமரிப்பாளருக்கு', hoCarry: 'பணிகள் அடுத்த ஷிப்ட்டுக்கு செல்கின்றன', hoNoCarry: 'மீதமுள்ள பணிகள் இல்லை. இன்றைய அனைத்தும் முடிந்தது.',
  hoInc: 'இன்றைய சம்பவங்கள்', hoNoInc: 'இன்று சம்பவங்கள் இல்லை.', hoWatch: 'கவனமாக பார்க்கவும்', copyNote: 'நகலெடு', copied: 'நகலெடுக்கப்பட்டது', hoLastShift: 'கடந்த ஷிப்ட்', hoForYou: 'கடந்த ஷிப்டிலிருந்து உங்கள் குடியிருப்பாளர்கள்',
  f_all: 'அனைத்தும்', f_task: 'பணிகள்', f_incident: 'சம்பவங்கள்', f_claim: 'கோரிக்கைகள்', latestIncClm: 'சமீபத்திய சம்பவங்கள் & கோரிக்கைகள்' })
Object.assign(en, { sosBreathing: 'Breathing trouble', sosOther: 'Other', sosSend: 'Send SOS to admin', bEmergency: 'Emergency', bMeeting: 'General meeting', bAnnounce: 'Announcement',
  aSendTitle: 'Send an alert to caregivers', aKind: 'Alert type', aWhereWhen: 'Where / when', aMessage: 'Message', aSendTo: 'Send to', aAll: 'Select all', aNone: 'Clear', aSendNow: 'Send alert now',
  aPickOne: 'Pick at least one person.', aFailed: 'Could not send. Check the connection and try again.', aFrom: 'From', aHandleIt: "I'm handling it", aOnMyWay: 'On my way', aAck: 'Got it', aSeen: 'Seen 👍',
  aReply: 'Open & reply', aWaiting: 'Waiting for a response', aHandling: 'Being handled', aResolved: 'Resolved', aRespondedIn: 'responded in', aNoReplies: 'No replies yet.', aTypeReply: 'Type a reply…', aSend: 'Send',
  aMarkResolved: 'Mark resolved', aSentTo: 'Sent to' })
Object.assign(ta, { sosBreathing: 'மூச்சுத் திணறல்', sosOther: 'மற்றவை', sosSend: 'நிர்வாகிக்கு SOS அனுப்பு', bEmergency: 'அவசரம்', bMeeting: 'பொதுக் கூட்டம்', bAnnounce: 'அறிவிப்பு',
  aSendTitle: 'பராமரிப்பாளர்களுக்கு எச்சரிக்கை', aKind: 'எச்சரிக்கை வகை', aWhereWhen: 'எங்கே / எப்போது', aMessage: 'செய்தி', aSendTo: 'யாருக்கு', aAll: 'அனைவரும்', aNone: 'அழி', aSendNow: 'இப்போது அனுப்பு',
  aPickOne: 'குறைந்தது ஒருவரைத் தேர்ந்தெடுக்கவும்.', aFailed: 'அனுப்ப முடியவில்லை. மீண்டும் முயலவும்.', aFrom: 'அனுப்பியவர்', aHandleIt: 'நான் கவனிக்கிறேன்', aOnMyWay: 'வருகிறேன்', aAck: 'சரி', aSeen: 'பார்த்தேன் 👍',
  aReply: 'திறந்து பதில்', aWaiting: 'பதிலுக்காக காத்திருக்கிறது', aHandling: 'கவனிக்கப்படுகிறது', aResolved: 'தீர்க்கப்பட்டது', aRespondedIn: 'பதில் நேரம்', aNoReplies: 'இன்னும் பதில் இல்லை.', aTypeReply: 'பதில் எழுதவும்…', aSend: 'அனுப்பு',
  aMarkResolved: 'தீர்க்கப்பட்டது', aSentTo: 'பெறுநர்கள்' })
Object.assign(en, { shifts: 'Shifts', shiftPlanner: 'Shift planner', shiftPlannerSub: 'Tap a box to assign Morning, Evening or Night.', thisWeek: 'This week', shMorning: 'Morning', shEvening: 'Evening', shNight: 'Night',
  understaffed: 'Understaffed shifts', minPer: 'need at least', staff: 'Staff', coverage: 'Staff per shift', ward: 'Ward', assigned: 'Assigned', tapRemove: 'tap to remove', tapAssign: 'Tap to assign',
  doubleWarn: 'This person already has a shift this day. Two shifts in a row means a long day.', shiftSaved: 'Shift assigned', shiftRemoved: 'Shift removed',
  myShifts: 'My shifts', myShiftsSub: 'Your shifts for the next two weeks.', noShifts: 'No shifts assigned yet.', onShiftNow: 'On shift now', onShift: 'On shift' })
Object.assign(ta, { shifts: 'ஷிப்ட்கள்', shiftPlanner: 'ஷிப்ட் திட்டம்', shiftPlannerSub: 'காலை, மாலை அல்லது இரவு ஒதுக்க பெட்டியைத் தட்டவும்.', thisWeek: 'இந்த வாரம்', shMorning: 'காலை', shEvening: 'மாலை', shNight: 'இரவு',
  understaffed: 'ஆட்கள் குறைவான ஷிப்ட்கள்', minPer: 'குறைந்தது', staff: 'ஊழியர்', coverage: 'ஷிப்ட் ஒன்றுக்கு ஊழியர்', ward: 'வார்டு', assigned: 'ஒதுக்கப்பட்டது', tapRemove: 'நீக்க தட்டவும்', tapAssign: 'ஒதுக்க தட்டவும்',
  doubleWarn: 'இவருக்கு இன்று ஏற்கனவே ஷிப்ட் உள்ளது.', shiftSaved: 'ஷிப்ட் ஒதுக்கப்பட்டது', shiftRemoved: 'ஷிப்ட் நீக்கப்பட்டது',
  myShifts: 'என் ஷிப்ட்கள்', myShiftsSub: 'அடுத்த இரண்டு வாரங்களுக்கான உங்கள் ஷிப்ட்கள்.', noShifts: 'இன்னும் ஷிப்ட் இல்லை.', onShiftNow: 'இப்போது பணியில்', onShift: 'பணியில்' })
Object.assign(en, { fastSosOn: 'Fast SOS on', fastSosOff: 'Fast SOS', fastSosHint: 'Check for alerts every 4 seconds (for the demo). Off = no automatic checks, to save credits.' })
Object.assign(ta, { fastSosOn: 'வேக SOS ஆன்', fastSosOff: 'வேக SOS', fastSosHint: 'டெமோவுக்கு 4 வினாடிக்கு ஒருமுறை சரிபார்க்கும்.' })
Object.assign(en, { rf_all: 'All', rf_high: 'High risk', rf_allergy: 'Has allergies', rf_open: 'Open tasks', sortBy: 'Sort', sortRisk: 'Risk first', sortName: 'Name A–Z', sortNew: 'Newest admitted',
  overview: 'Overview', daysWithUs: 'days with us', weeklySummary: 'Auto summary', last7days: 'Last 7 days', makeSummary: 'Make summary',
  wsTasks: 'had care tasks done this week:', wsInc: 'incident(s) this week', wsNoInc: 'No incidents this week.', wsLate: 'task(s) are overdue and need attention', wsNoLate: 'No overdue tasks.',
  wsClm: 'expense claim(s)', wsHigh: 'Needs close attention: please check in often.', wsMed: 'Stable, keep an eye on open items.', wsLow: 'Doing well overall.',
  emergencyInfo: 'Emergency info', printCard: 'Print for ambulance', family: 'Family', call: 'Call', waHello: 'Hello, this is Hearthline care home about' })
Object.assign(ta, { rf_all: 'அனைத்தும்', rf_high: 'அதிக ஆபத்து', rf_allergy: 'ஒவ்வாமை உள்ளவர்', rf_open: 'திறந்த பணிகள்', sortBy: 'வரிசை', sortRisk: 'ஆபத்து முதலில்', sortName: 'பெயர்', sortNew: 'புதிதாக சேர்ந்தவர்',
  overview: 'கண்ணோட்டம்', daysWithUs: 'நாட்கள் எங்களுடன்', weeklySummary: 'தானியங்கு சுருக்கம்', last7days: 'கடந்த 7 நாட்கள்', makeSummary: 'சுருக்கம் உருவாக்கு',
  wsTasks: 'இந்த வாரம் முடிந்த பணிகள்:', wsInc: 'இந்த வார சம்பவங்கள்', wsNoInc: 'இந்த வாரம் சம்பவம் இல்லை.', wsLate: 'பணிகள் தாமதமாகியுள்ளன', wsNoLate: 'தாமதமான பணிகள் இல்லை.',
  wsClm: 'செலவு கோரிக்கைகள்', wsHigh: 'அதிக கவனம் தேவை.', wsMed: 'நிலையாக உள்ளார்.', wsLow: 'நன்றாக உள்ளார்.',
  emergencyInfo: 'அவசர தகவல்', printCard: 'ஆம்புலன்ஸுக்கு அச்சிடு', family: 'குடும்பம்', call: 'அழை', waHello: 'வணக்கம், Hearthline இல்லத்திலிருந்து' })
Object.assign(en, { sampleTitle: 'Or look around with sample data (no backend):', sampleAdmin: 'Sample: Admin', sampleCare: 'Sample: Caregiver', sampleBanner: 'Sample data mode: nothing is saved to the real system. Log out to leave.' })
Object.assign(ta, { sampleTitle: 'அல்லது மாதிரி தரவுடன் பார்க்கவும்:', sampleAdmin: 'மாதிரி: நிர்வாகி', sampleCare: 'மாதிரி: பராமரிப்பாளர்', sampleBanner: 'மாதிரி தரவு: உண்மை அமைப்பில் எதுவும் சேமிக்கப்படாது.' })
Object.assign(en, { tk_today: 'Today', tk_min: 'min', tk_h: 'h', tk_d: 'd', tk_late: 'late', tk_in: 'in', tk_allergy: 'Allergy', tk_allergyCheck: 'check before giving',
  tk_doneToday: 'done today', tk_nextUp: 'Next up', tk_nothingNext: 'Nothing coming up', tk_quick: 'Quick add', tk_search: 'Search task, resident or staff', tk_group: 'Group by time',
  tk_noMatch: 'No tasks match this filter.', tk_markedDone: 'marked done', tk_undo: 'Undo',
  tf_today: 'Today', tf_overdue: 'Overdue', tf_week: 'This week', tf_high: 'High priority', tf_all: 'All',
  slot_overdue: 'Overdue', slot_morning: 'Morning', slot_afternoon: 'Afternoon', slot_evening: 'Evening', slot_later: 'Coming days', slot_done: 'Done',
  tpl_med: 'Medication', tpl_bp: 'BP check', tpl_sugar: 'Sugar check', tpl_walk: 'Walk',
  tpl_med_title: 'Medication round', tpl_bp_title: 'Blood pressure check', tpl_sugar_title: 'Sugar check', tpl_walk_title: 'Assisted walk' })
Object.assign(ta, { tk_today: 'இன்று', tk_min: 'நிமி', tk_h: 'மணி', tk_d: 'நாள்', tk_late: 'தாமதம்', tk_in: 'இன்னும்', tk_allergy: 'ஒவ்வாமை', tk_allergyCheck: 'கொடுக்கும் முன் சரிபார்க்கவும்',
  tk_doneToday: 'இன்று முடிந்தது', tk_nextUp: 'அடுத்தது', tk_nothingNext: 'அடுத்து எதுவும் இல்லை', tk_quick: 'விரைவுச் சேர்', tk_search: 'பணி, குடியிருப்பாளர் அல்லது பணியாளர் தேடு', tk_group: 'நேரப்படி குழுவாக்கு',
  tk_noMatch: 'இந்த வடிகட்டிக்கு பணிகள் இல்லை.', tk_markedDone: 'முடிந்தது', tk_undo: 'திரும்பப் பெறு',
  tf_today: 'இன்று', tf_overdue: 'தாமதம்', tf_week: 'இந்த வாரம்', tf_high: 'அதிக முன்னுரிமை', tf_all: 'அனைத்தும்',
  slot_overdue: 'தாமதம்', slot_morning: 'காலை', slot_afternoon: 'மதியம்', slot_evening: 'மாலை', slot_later: 'வரும் நாட்கள்', slot_done: 'முடிந்தவை',
  tpl_med: 'மருந்து', tpl_bp: 'BP சோதனை', tpl_sugar: 'சர்க்கரை சோதனை', tpl_walk: 'நடை',
  tpl_med_title: 'மருந்து வழங்கல்', tpl_bp_title: 'இரத்த அழுத்த சோதனை', tpl_sugar_title: 'சர்க்கரை சோதனை', tpl_walk_title: 'உதவியுடன் நடை' })

// Settings, roles, reassign reasons (19 Dec)
Object.assign(en, { settings: 'Settings', setProfile: 'My profile', setRole: 'Role', setSwitch: 'Switch account', setSwitchHint: 'Accounts used on this device. Switching asks for that account\'s password.',
  setSwitchBtn: 'Switch', setForget: 'Remove from this device', setNoOthers: 'No other accounts on this device yet.', setAddAccount: 'Sign in to another account',
  setLook: 'Language and look', setLanguage: 'Language', setSounds: 'Alert sounds', setSoundOn: 'Sounds', setOn: 'On', setOff: 'Off', setVolume: 'Volume',
  setTestEmergency: 'Test emergency siren', setTestAnnounce: 'Test announcement chime', setSoundHint: 'Emergencies play a loud siren. Announcements play a soft chime.',
  setAbout: 'About Hearthline', setPrototype: 'prototype', setAboutText: 'Care home operations in one place: residents, tasks, shifts, incidents, claims and SOS alerts, in English and Tamil.',
  rr_leave: 'Caregiver on leave or sick', rr_shift: 'Shift ended', rr_load: 'Workload too high', rr_skill: 'Needs a nurse or a specific skill', rr_request: "Resident's request", rr_emergency: 'Caregiver busy with an emergency', rr_other: 'Other', rr_note: 'Short note',
  assignedCaregiver: 'Assigned caregiver', assignedHint: 'Only this caregiver will see this resident.', myResidentsNote: 'You can see the residents assigned to you. Only the admin can make changes.',
  notYourResident: 'This resident is not assigned to you.', editResident: 'Edit details', viewOnly: 'View only' })
Object.assign(ta, { settings: 'அமைப்புகள்', setProfile: 'என் சுயவிவரம்', setRole: 'பங்கு', setSwitch: 'கணக்கை மாற்று', setSwitchHint: 'இந்தச் சாதனத்தில் பயன்படுத்திய கணக்குகள். மாற கடவுச்சொல் கேட்கப்படும்.',
  setSwitchBtn: 'மாறு', setForget: 'இந்த சாதனத்திலிருந்து நீக்கு', setNoOthers: 'இந்த சாதனத்தில் வேறு கணக்குகள் இல்லை.', setAddAccount: 'வேறு கணக்கில் உள்நுழை',
  setLook: 'மொழி மற்றும் தோற்றம்', setLanguage: 'மொழி', setSounds: 'எச்சரிக்கை ஒலிகள்', setSoundOn: 'ஒலிகள்', setOn: 'ஆன்', setOff: 'ஆஃப்', setVolume: 'ஒலி அளவு',
  setTestEmergency: 'அவசர சைரனைச் சோதி', setTestAnnounce: 'அறிவிப்பு மணியைச் சோதி', setSoundHint: 'அவசரத்திற்கு உரத்த சைரன். அறிவிப்புக்கு மென்மையான மணி ஒலி.',
  setAbout: 'Hearthline பற்றி', setPrototype: 'முன்மாதிரி', setAboutText: 'குடியிருப்பாளர்கள், பணிகள், ஷிஃப்ட்கள், சம்பவங்கள், கோரிக்கைகள், SOS: அனைத்தும் ஒரே இடத்தில், ஆங்கிலம் மற்றும் தமிழில்.',
  rr_leave: 'பராமரிப்பாளர் விடுப்பில் / உடல்நலமில்லை', rr_shift: 'ஷிஃப்ட் முடிந்தது', rr_load: 'வேலைப்பளு அதிகம்', rr_skill: 'செவிலியர் / சிறப்புத் திறன் தேவை', rr_request: 'குடியிருப்பாளரின் கோரிக்கை', rr_emergency: 'பராமரிப்பாளர் அவசரத்தில் உள்ளார்', rr_other: 'மற்றவை', rr_note: 'சிறு குறிப்பு',
  assignedCaregiver: 'ஒதுக்கப்பட்ட பராமரிப்பாளர்', assignedHint: 'இந்தப் பராமரிப்பாளர் மட்டுமே இவரைப் பார்க்க முடியும்.', myResidentsNote: 'உங்களுக்கு ஒதுக்கப்பட்ட குடியிருப்பாளர்களை மட்டும் பார்க்கலாம். மாற்றங்களை நிர்வாகி மட்டுமே செய்ய முடியும்.',
  notYourResident: 'இந்தக் குடியிருப்பாளர் உங்களுக்கு ஒதுக்கப்படவில்லை.', editResident: 'விவரங்களைத் திருத்து', viewOnly: 'பார்வை மட்டும்' })

// Incidents, claims, compliance, reports, login, caregiver phone (19 Dec)
Object.assign(en, { allIncidents: 'All incidents', allIncidentsSub: 'Every incident reported in the home. Filter, review and close.',
  severity: 'Severity', sevLow: 'Low', sevMedium: 'Medium', sevHigh: 'High', sevCritical: 'Critical',
  sevLowHint: 'No harm, just noting it', sevMediumHint: 'Minor harm, keep watching', sevHighHint: 'Needs a doctor or nurse today', sevCriticalHint: 'Emergency, act now',
  pickSeverity: 'Please choose how serious it is.', triageEmpty: 'After you submit, the AI triage card shows the priority, what is missing and the next steps.',
  triageTitle: 'AI triage', nextSteps: 'Next steps', stOpen: 'Open', stReviewed: 'Reviewed', stClosed: 'Closed',
  noMatchList: 'Nothing matches these filters.', markReviewed: 'Mark reviewed', closeIt: 'Close', reopen: 'Reopen',
  localStatusNote: 'Review status is saved on this device for now.',
  allClaims: 'All claims', allClaimsSub: 'Every expense claim filed by staff. Approve or reject.', stPending: 'Pending', stApproved: 'Approved', stRejected: 'Rejected',
  submittedBy: 'Filed by', byWord: 'by', approve: 'Approve', reject: 'Reject', undoDecision: 'Undo',
  complianceMine: 'Your overdue tasks. Finish them to keep the home on track.', compScore: 'on time', compGood: 'Great, the home is on track', compOk: 'A few checks need attention', compBad: 'Many checks are overdue',
  compExplain: '{a} of {b} tasks due so far were done on time.', overdueItems: 'Overdue items', fixIt: 'Fix',
  downloadPdf: 'Download PDF', regenerate: 'Refresh report', reportEmpty: 'Press Generate report to build a one-page summary with charts and an AI summary.', generatedOn: 'Generated', incidentsByType: 'Incidents by type', spendByCategory: 'Claims by category',
  loginArtTitle: 'Every resident, every carer, one calm place.', home: 'Home', menu: 'Menu' })
Object.assign(ta, { allIncidents: 'அனைத்து சம்பவங்கள்', allIncidentsSub: 'இல்லத்தில் பதிவான அனைத்து சம்பவங்களும். வடிகட்டி, மறுஆய்வு செய்து மூடவும்.',
  severity: 'தீவிரம்', sevLow: 'குறைவு', sevMedium: 'நடுத்தரம்', sevHigh: 'அதிகம்', sevCritical: 'மிக அவசரம்',
  sevLowHint: 'பாதிப்பு இல்லை, பதிவுக்காக', sevMediumHint: 'சிறு பாதிப்பு, கவனிக்கவும்', sevHighHint: 'இன்று மருத்துவர்/செவிலியர் தேவை', sevCriticalHint: 'அவசரம், உடனே செயல்படவும்',
  pickSeverity: 'எவ்வளவு தீவிரம் என்பதைத் தேர்ந்தெடுக்கவும்.', triageEmpty: 'சமர்ப்பித்த பின், AI முன்னுரிமை, விடுபட்டவை, அடுத்த படிகளைக் காட்டும்.',
  triageTitle: 'AI மதிப்பீடு', nextSteps: 'அடுத்த படிகள்', stOpen: 'திறந்தது', stReviewed: 'மறுஆய்வு செய்யப்பட்டது', stClosed: 'மூடப்பட்டது',
  noMatchList: 'இந்த வடிகட்டிகளுக்கு எதுவும் இல்லை.', markReviewed: 'மறுஆய்வு செய்தேன்', closeIt: 'மூடு', reopen: 'மீண்டும் திற',
  localStatusNote: 'மறுஆய்வு நிலை தற்போது இந்த சாதனத்தில் சேமிக்கப்படுகிறது.',
  allClaims: 'அனைத்து கோரிக்கைகள்', allClaimsSub: 'ஊழியர்கள் தாக்கல் செய்த அனைத்து செலவுக் கோரிக்கைகள். ஏற்கவும் அல்லது நிராகரிக்கவும்.', stPending: 'நிலுவையில்', stApproved: 'ஏற்கப்பட்டது', stRejected: 'நிராகரிக்கப்பட்டது',
  submittedBy: 'தாக்கல் செய்தவர்', byWord: '-', approve: 'ஏற்கவும்', reject: 'நிராகரி', undoDecision: 'திரும்பப் பெறு',
  complianceMine: 'உங்கள் தாமதமான பணிகள். அவற்றை முடிக்கவும்.', compScore: 'நேரத்தில்', compGood: 'சிறப்பு, இல்லம் சரியான பாதையில்', compOk: 'சில சோதனைகள் கவனம் தேவை', compBad: 'பல சோதனைகள் தாமதம்',
  compExplain: 'இதுவரை உள்ள {b} பணிகளில் {a} நேரத்தில் முடிந்தன.', overdueItems: 'தாமதமானவை', fixIt: 'சரிசெய்',
  downloadPdf: 'PDF பதிவிறக்கு', regenerate: 'அறிக்கையைப் புதுப்பி', reportEmpty: 'வரைபடங்கள் மற்றும் AI சுருக்கத்துடன் ஒரு பக்க அறிக்கைக்கு "அறிக்கை உருவாக்கு" அழுத்தவும்.', generatedOn: 'உருவாக்கப்பட்டது', incidentsByType: 'வகைவாரியாகச் சம்பவங்கள்', spendByCategory: 'வகைவாரியாகக் கோரிக்கைகள்',
  loginArtTitle: 'ஒவ்வொரு குடியிருப்பாளரும், ஒவ்வொரு பராமரிப்பாளரும், ஒரே அமைதியான இடத்தில்.', home: 'முகப்பு', menu: 'மெனு' })

// Detail pages, my reports, reject reasons (19 Dec)
Object.assign(en, { myReports: 'My reports', myReportsSub: 'Incidents you reported and their status.', myClaims: 'My claims', myClaimsSub: 'Claims you filed and their status.',
  viewDetails: 'View', historyTitle: 'History', submittedWord: 'Submitted', reasonWord: 'Reason', notFoundOrNotYours: 'This record was not found, or it is not one of yours.',
  noAiSaved: 'No AI review saved for this record.', aiCheck: 'check', flagged: 'Problems flagged', missingInfo: 'Missing', note: 'Note',
  rejectWhy: 'Why are you rejecting it?', confirmReject: 'Reject claim', rj_receipt: 'No receipt attached', rj_amount: 'Amount too high', rj_cover: 'Not covered by policy', rj_dup: 'Duplicate claim', rj_details: 'Details missing or wrong', rj_other: 'Other',
  byCaregiver: 'By caregiver', byResident: 'By resident', whyMatters: 'Why it matters',
  ik_med: 'Missed medicine', ik_check: 'Missed check', ik_care: 'Missed care task',
  ik_med_why: 'A late or missed dose can make the resident unwell. Give it now or call the nurse.', ik_check_why: 'Missed checks hide early warning signs like high BP or sugar.', ik_care_why: 'Late care tasks add up and lower the home’s care quality score.' })
Object.assign(ta, { myReports: 'என் அறிக்கைகள்', myReportsSub: 'நீங்கள் பதிவு செய்த சம்பவங்களும் அவற்றின் நிலையும்.', myClaims: 'என் கோரிக்கைகள்', myClaimsSub: 'நீங்கள் தாக்கல் செய்த கோரிக்கைகளும் நிலையும்.',
  viewDetails: 'பார்', historyTitle: 'வரலாறு', submittedWord: 'சமர்ப்பிக்கப்பட்டது', reasonWord: 'காரணம்', notFoundOrNotYours: 'இந்தப் பதிவு இல்லை அல்லது உங்களுடையது அல்ல.',
  noAiSaved: 'இதற்கு AI மதிப்பீடு இல்லை.', aiCheck: 'சோதனை', flagged: 'கண்டறிந்த சிக்கல்கள்', missingInfo: 'விடுபட்டவை', note: 'குறிப்பு',
  rejectWhy: 'ஏன் நிராகரிக்கிறீர்கள்?', confirmReject: 'கோரிக்கையை நிராகரி', rj_receipt: 'ரசீது இல்லை', rj_amount: 'தொகை அதிகம்', rj_cover: 'கொள்கையில் அடங்காது', rj_dup: 'இரட்டைக் கோரிக்கை', rj_details: 'விவரங்கள் இல்லை / தவறு', rj_other: 'மற்றவை',
  byCaregiver: 'பராமரிப்பாளர் வாரியாக', byResident: 'குடியிருப்பாளர் வாரியாக', whyMatters: 'ஏன் முக்கியம்',
  ik_med: 'மருந்து தவறியது', ik_check: 'பரிசோதனை தவறியது', ik_care: 'பராமரிப்புப் பணி தவறியது',
  ik_med_why: 'தாமதமான மருந்து உடல்நலத்தைப் பாதிக்கும். இப்போதே கொடுக்கவும் அல்லது செவிலியரை அழைக்கவும்.', ik_check_why: 'தவறிய பரிசோதனைகள் BP, சர்க்கரை போன்ற எச்சரிக்கைகளை மறைக்கும்.', ik_care_why: 'தாமதமான பணிகள் இல்லத்தின் பராமரிப்புத் தரத்தைக் குறைக்கும்.' })

Object.assign(en, { showingN: 'Showing {n} of {total} residents · tap a row to open the full profile', room: 'Room', risk: 'Risk' })
Object.assign(ta, { showingN: '{total} இல் {n} குடியிருப்பாளர்கள் · முழு விவரத்திற்கு வரிசையைத் தொடவும்', room: 'அறை', risk: 'ஆபத்து' })
Object.assign(en, { createAccount: 'Create your account', createSub: 'Use the email your care home admin invited. Choose your own password.', firstTime: 'First time here? Create your account', haveAccount: 'Already have an account? Sign in', pwHint: 'At least 8 characters.', checkEmail: 'Account created. Open the confirmation email we sent you, then sign in here.', notInvited: 'This email has not been invited yet. Ask your admin to invite you.', alreadyUser: 'This email already has an account. Please sign in.', notConfirmed: 'Please confirm your email first (check your inbox), then sign in.', signInAgain: 'Please sign out and sign in again.',
  linkStaff: 'Link to staff', newPerson: 'New person (new ID)', staffAccess: 'Staff accounts', staffAccessHint: 'Invite staff by email. Only invited people can create an account, and they get the role you choose here. Worker IDs are made automatically.', invite: 'Invite', inviteSent: '{email} is invited. Tell them to open Hearthline, tap "First time here?" and create their account.', inviteExists: 'This email is already invited.', joined: 'Joined', invited: 'Invited', cancelInvite: 'Cancel invite', noInvites: 'No invites yet.' })
Object.assign(ta, { createAccount: 'உங்கள் கணக்கை உருவாக்குங்கள்', createSub: 'நிர்வாகி அழைத்த மின்னஞ்சலைப் பயன்படுத்தவும். உங்கள் கடவுச்சொல்லைத் தேர்ந்தெடுக்கவும்.', firstTime: 'முதல் முறையா? கணக்கை உருவாக்குங்கள்', haveAccount: 'ஏற்கனவே கணக்கு உள்ளதா? உள்நுழைக', pwHint: 'குறைந்தது 8 எழுத்துகள்.', checkEmail: 'கணக்கு உருவானது. உறுதிப்படுத்தும் மின்னஞ்சலைத் திறந்து, பின் இங்கே உள்நுழைக.', notInvited: 'இந்த மின்னஞ்சல் இன்னும் அழைக்கப்படவில்லை. நிர்வாகியிடம் கேளுங்கள்.', alreadyUser: 'இந்த மின்னஞ்சலுக்கு ஏற்கனவே கணக்கு உள்ளது. உள்நுழைக.', notConfirmed: 'முதலில் மின்னஞ்சலை உறுதிப்படுத்தவும், பின் உள்நுழைக.', signInAgain: 'வெளியேறி மீண்டும் உள்நுழையவும்.',
  linkStaff: 'பணியாளருடன் இணை', newPerson: 'புதிய நபர் (புதிய ID)', staffAccess: 'பணியாளர் கணக்குகள்', staffAccessHint: 'மின்னஞ்சல் மூலம் பணியாளர்களை அழைக்கவும். அழைக்கப்பட்டவர்கள் மட்டுமே கணக்கை உருவாக்க முடியும்.', invite: 'அழை', inviteSent: '{email} அழைக்கப்பட்டார். Hearthline-ஐத் திறந்து "முதல் முறையா?" என்பதைத் தொடச் சொல்லுங்கள்.', inviteExists: 'இந்த மின்னஞ்சல் ஏற்கனவே அழைக்கப்பட்டது.', joined: 'இணைந்தார்', invited: 'அழைக்கப்பட்டார்', cancelInvite: 'அழைப்பை ரத்து செய்', noInvites: 'இன்னும் அழைப்புகள் இல்லை.' })
Object.assign(en, { getAiSummary: 'Get AI summary', refreshHint: 'Load the latest data (uses a few credits)' })
Object.assign(ta, { getAiSummary: 'AI சுருக்கம் பெறு', refreshHint: 'புதிய தரவை ஏற்று' })
Object.assign(en, { updatedAt: 'Updated', locPlaceholder: 'Room 12, dining hall…', clearFilters: 'Clear filters', myShifts: en.myShifts || 'My shifts' })
Object.assign(ta, { updatedAt: 'புதுப்பித்தது', locPlaceholder: 'அறை 12, உணவுக் கூடம்…', clearFilters: 'வடிகட்டிகளை நீக்கு' })

// Admin edit / delete (19 Dec)
Object.assign(en, { edit: 'Edit', delete: 'Delete', deleting: 'Deleting…', yesDelete: 'Yes, delete', cannotUndo: 'This cannot be undone.',
  deleteResident: 'Delete resident', deleteResidentText: 'Are you sure? This removes the resident and their {n} open task(s). Their incidents and claims stay on record.',
  deleteTask: 'Delete task', deleteTaskText: 'Are you sure you want to delete this task?', taskDeleted: 'Task deleted.',
  editTask: 'Edit task', editTaskHint: 'To change who does it, use Reassign.',
  notAllowed: 'Only the admin can do this. If you are the admin, sign out and sign in again.', inUse: 'This record is still linked to other records, so it cannot be deleted.' })
Object.assign(ta, { edit: 'திருத்து', delete: 'நீக்கு', deleting: 'நீக்குகிறது…', yesDelete: 'ஆம், நீக்கு', cannotUndo: 'இதைத் திரும்பப் பெற முடியாது.',
  deleteResident: 'குடியிருப்பாளரை நீக்கு', deleteResidentText: 'உறுதியா? இவரும் இவரின் {n} நிலுவைப் பணிகளும் நீக்கப்படும். சம்பவங்களும் கோரிக்கைகளும் பதிவில் இருக்கும்.',
  deleteTask: 'பணியை நீக்கு', deleteTaskText: 'இந்தப் பணியை நீக்க வேண்டுமா?', taskDeleted: 'பணி நீக்கப்பட்டது.',
  editTask: 'பணியைத் திருத்து', editTaskHint: 'யார் செய்வது என்பதை மாற்ற, "மாற்றி ஒதுக்கு" பயன்படுத்தவும்.',
  notAllowed: 'இதை நிர்வாகி மட்டுமே செய்ய முடியும். நீங்கள் நிர்வாகி என்றால், வெளியேறி மீண்டும் உள்நுழையவும்.', inUse: 'இந்தப் பதிவு மற்ற பதிவுகளுடன் இணைந்துள்ளதால் நீக்க முடியாது.' })
Object.assign(en, { report: 'Report' })
Object.assign(ta, { report: 'பதிவு' })

Object.assign(en, { todaysTasks: "Today's tasks", noIncidentsYet: 'No incidents yet', overdueCap: 'Overdue', needsCover: 'Needs cover', notOnShift: 'not on shift', cardsView: 'Cards', listView: 'List' })
Object.assign(ta, { todaysTasks: 'இன்றைய பணிகள்', noIncidentsYet: 'சம்பவங்கள் இல்லை', overdueCap: 'தாமதம்', needsCover: 'மாற்று ஆள் தேவை', notOnShift: 'ஷிப்டில் இல்லை', cardsView: 'அட்டைகள்', listView: 'பட்டியல்', tasksThisWeek: 'இந்த வாரப் பணிகள்', incidentsByType: 'வகைப்படி சம்பவங்கள்',
  sevLowHint: 'பாதிப்பு இல்லை', sevMediumHint: 'சிறு பாதிப்பு', sevHighHint: 'இன்றே மருத்துவர்', sevCriticalHint: 'உடனே செயல்படவும்' })
Object.assign(en, { pTask: 'Task', pAssigned: 'Assigned to', hoTitle: 'Shift handover' })
Object.assign(ta, { pTask: 'பணி', pAssigned: 'ஒதுக்கப்பட்டவர்', hoTitle: 'ஷிப்ட் ஒப்படைப்பு' })
Object.assign(en, { cancelTask: 'Cancel task', taskCancelled: 'Task cancelled.' })
// Claims: the home checks, the insurance company decides. Family email.
Object.assign(en, {
  allClaimsSub: 'Check each claim here first, then send it to the insurance company. The insurer decides.', stPending: 'To check', stReturned: 'Sent back', stChecked: 'Checked', stSent: 'Sent to insurer',
  markChecked: 'Mark as checked', sendBack: 'Send back', markSent: 'Mark as sent to insurer', checkAgain: 'Check again', rejectWhy: 'What needs fixing?', confirmReject: 'Send back', rj_amount: 'Amount looks wrong', rj_cover: 'May not be covered by the policy',
  cl_Pending: 'Check the details and receipt before this goes to the insurance company.', cl_Returned: 'Sent back to staff. Once the details are fixed, the admin checks it again.', cl_Checked: 'Details checked. Ready to send to the insurance company.', cl_Sent: 'Sent to the insurance company. The insurer makes the decision.',
  familyEmail: 'Family email', emailWord: 'Email', noFamilyEmail: 'No family email yet. Add it in Edit details.',
})
Object.assign(ta, {
  allClaimsSub: 'முதலில் இங்கே சரிபார்த்து, பிறகு காப்பீட்டு நிறுவனத்திற்கு அனுப்பவும். முடிவு காப்பீட்டு நிறுவனத்துடையது.', stPending: 'சரிபார்க்க வேண்டும்', stReturned: 'திருப்பி அனுப்பப்பட்டது', stChecked: 'சரிபார்க்கப்பட்டது', stSent: 'காப்பீட்டுக்கு அனுப்பப்பட்டது',
  markChecked: 'சரிபார்த்தாயிற்று', sendBack: 'திருப்பி அனுப்பு', markSent: 'காப்பீட்டுக்கு அனுப்பியதாகக் குறி', checkAgain: 'மீண்டும் சரிபார்', rejectWhy: 'எதைச் சரிசெய்ய வேண்டும்?', confirmReject: 'திருப்பி அனுப்பு', rj_amount: 'தொகை தவறாகத் தெரிகிறது', rj_cover: 'கொள்கையில் அடங்காமல் இருக்கலாம்',
  cl_Pending: 'காப்பீட்டு நிறுவனத்திற்கு அனுப்பும் முன் விவரங்களையும் ரசீதையும் சரிபார்க்கவும்.', cl_Returned: 'ஊழியர்களுக்குத் திருப்பி அனுப்பப்பட்டது. சரிசெய்த பிறகு நிர்வாகி மீண்டும் சரிபார்ப்பார்.', cl_Checked: 'விவரங்கள் சரிபார்க்கப்பட்டன. காப்பீட்டு நிறுவனத்திற்கு அனுப்பத் தயார்.', cl_Sent: 'காப்பீட்டு நிறுவனத்திற்கு அனுப்பப்பட்டது. முடிவு அவர்களுடையது.',
  familyEmail: 'குடும்ப மின்னஞ்சல்', emailWord: 'மின்னஞ்சல்', noFamilyEmail: 'குடும்ப மின்னஞ்சல் இல்லை. விவரங்களைத் திருத்து பகுதியில் சேர்க்கவும்.',
})
Object.assign(en, { guardianSec: 'Family or guardian', careSec: 'Care details', guardianName: 'Admitted by (name)', guardianRelation: 'Relation to resident', familyEmailHint: 'Needed for email updates', addFamilyEmail: 'Add family email', residentPartly: 'Resident added, but the family details were not saved. Please add them in Edit details.', 'rel_Son': 'Son', 'rel_Daughter': 'Daughter', 'rel_Husband': 'Husband', 'rel_Wife': 'Wife', 'rel_Brother': 'Brother', 'rel_Sister': 'Sister', 'rel_Grandchild': 'Grandchild', 'rel_Other relative': 'Other relative', 'rel_Friend': 'Friend', 'rel_Legal guardian': 'Legal guardian' })
Object.assign(ta, { guardianSec: 'குடும்பம் / பாதுகாவலர்', careSec: 'பராமரிப்பு விவரங்கள்', guardianName: 'சேர்த்தவர் பெயர்', guardianRelation: 'குடியிருப்பாளருடன் உறவு', familyEmailHint: 'மின்னஞ்சல் தகவல்களுக்குத் தேவை', addFamilyEmail: 'குடும்ப மின்னஞ்சல் சேர்', residentPartly: 'குடியிருப்பாளர் சேர்க்கப்பட்டார், ஆனால் குடும்ப விவரங்கள் சேமிக்கப்படவில்லை. திருத்து பகுதியில் சேர்க்கவும்.', 'rel_Son': 'மகன்', 'rel_Daughter': 'மகள்', 'rel_Husband': 'கணவர்', 'rel_Wife': 'மனைவி', 'rel_Brother': 'சகோதரர்', 'rel_Sister': 'சகோதரி', 'rel_Grandchild': 'பேரன் / பேத்தி', 'rel_Other relative': 'பிற உறவினர்', 'rel_Friend': 'நண்பர்', 'rel_Legal guardian': 'சட்டப்பூர்வ பாதுகாவலர்' })
Object.assign(en, { relFamily: 'Family', relOther: 'No family, or admitted by someone else', rel_Caretaker: 'Caretaker', rel_Neighbour: 'Neighbour', 'rel_Social worker': 'Social worker', 'rel_NGO or trust': 'NGO or trust', 'rel_Other person': 'Other person',
  phName: 'e.g. Lakshmi Raman', phAge: 'e.g. 78', phGuardian: 'e.g. Ravi Kumar', phPhone: 'e.g. 98765 43210', phEmail: 'e.g. ravi@gmail.com', phCond: 'e.g. Diabetes, high blood pressure', phAllergy: 'e.g. Penicillin', phMeds: 'e.g. Metformin 500 mg, morning', phCare: 'e.g. Help with walking, low-salt diet', phNotes: 'e.g. Likes evening walks' })
Object.assign(ta, { relFamily: 'குடும்பம்', relOther: 'குடும்பம் இல்லை / வேறொருவர் சேர்த்தார்', rel_Caretaker: 'கவனிப்பாளர்', rel_Neighbour: 'அண்டை வீட்டார்', 'rel_Social worker': 'சமூகப் பணியாளர்', 'rel_NGO or trust': 'தொண்டு நிறுவனம் / அறக்கட்டளை', 'rel_Other person': 'வேறொருவர்',
  phName: 'எ.கா. லட்சுமி ராமன்', phAge: 'எ.கா. 78', phGuardian: 'எ.கா. ரவி குமார்', phPhone: 'எ.கா. 98765 43210', phEmail: 'எ.கா. ravi@gmail.com', phCond: 'எ.கா. நீரிழிவு, உயர் இரத்த அழுத்தம்', phAllergy: 'எ.கா. பெனிசிலின்', phMeds: 'எ.கா. மெட்ஃபார்மின் 500 மி.கி, காலை', phCare: 'எ.கா. நடக்க உதவி, உப்பு குறைந்த உணவு', phNotes: 'எ.கா. மாலை நடை பிடிக்கும்' })
Object.assign(en, { stCancelled: 'Cancelled', slot_cancelled: 'Cancelled', doneLate: 'finished late', rpOnTime: 'Tasks done on time', futureTime: 'The date and time cannot be in the future.' })
Object.assign(ta, { stCancelled: 'ரத்து', slot_cancelled: 'ரத்து செய்யப்பட்டவை', doneLate: 'தாமதமாக முடிந்தவை', rpOnTime: 'நேரத்தில் முடிந்த பணிகள்', futureTime: 'தேதியும் நேரமும் எதிர்காலத்தில் இருக்கக்கூடாது.' })
Object.assign(ta, { cancelTask: 'பணியை ரத்து செய்', taskCancelled: 'பணி ரத்து செய்யப்பட்டது.' })

// Leave and permission requests (21 Dec)
Object.assign(en, { leave: 'Leave', lvSub: 'Ask for leave or a few hours of permission. Your admin approves it here.', lvAdminSub: 'Leave and permission requests from your staff. Approve or reject them.',
  lvApply: 'New request', lvType: 'Type', lvLeave: 'Leave', lvSick: 'Sick leave', lvPermission: 'Permission (a few hours)', lvFrom: 'From', lvTo: 'To', lvDate: 'Date', lvFromTime: 'From time', lvToTime: 'To time',
  lvReason: 'Reason', lvReasonPh: 'Family function, hospital visit…', lvSend: 'Send request', lvSent: 'Request sent to admin.', lvMine: 'My requests', lvNone: 'No requests yet.', lvNoneAdmin: 'No requests here.',
  lvPending: 'Pending', lvApproved: 'Approved', lvRejected: 'Rejected', lvDays: 'days', lvNote: 'Reason for rejecting (optional)', lvApprovedMsg: 'Request approved.', lvRejectedMsg: 'Request rejected.',
  lvWithdraw: 'Withdraw', lvWithdrawn: 'Request withdrawn.', lvBadDates: 'The "To" date must be on or after the "From" date.', lvBadTimes: 'The end time must be after the start time.' })
Object.assign(ta, { leave: 'விடுப்பு', lvSub: 'விடுப்பு அல்லது சில மணி நேர அனுமதி கேளுங்கள். நிர்வாகி இங்கே ஒப்புதல் தருவார்.', lvAdminSub: 'ஊழியர்களின் விடுப்பு மற்றும் அனுமதி கோரிக்கைகள். ஒப்புதல் அல்லது நிராகரிக்கவும்.',
  lvApply: 'புதிய கோரிக்கை', lvType: 'வகை', lvLeave: 'விடுப்பு', lvSick: 'மருத்துவ விடுப்பு', lvPermission: 'அனுமதி (சில மணி நேரம்)', lvFrom: 'தொடக்கம்', lvTo: 'முடிவு', lvDate: 'தேதி', lvFromTime: 'தொடக்க நேரம்', lvToTime: 'முடிவு நேரம்',
  lvReason: 'காரணம்', lvReasonPh: 'குடும்ப நிகழ்வு, மருத்துவமனை…', lvSend: 'கோரிக்கை அனுப்பு', lvSent: 'கோரிக்கை நிர்வாகிக்கு அனுப்பப்பட்டது.', lvMine: 'என் கோரிக்கைகள்', lvNone: 'இன்னும் கோரிக்கைகள் இல்லை.', lvNoneAdmin: 'இங்கே கோரிக்கைகள் இல்லை.',
  lvPending: 'நிலுவை', lvApproved: 'ஒப்புதல்', lvRejected: 'நிராகரிப்பு', lvDays: 'நாட்கள்', lvNote: 'நிராகரிக்கும் காரணம் (விருப்பம்)', lvApprovedMsg: 'கோரிக்கை ஒப்புதல் பெற்றது.', lvRejectedMsg: 'கோரிக்கை நிராகரிக்கப்பட்டது.',
  lvWithdraw: 'திரும்பப் பெறு', lvWithdrawn: 'கோரிக்கை திரும்பப் பெறப்பட்டது.', lvBadDates: '"முடிவு" தேதி "தொடக்க" தேதிக்கு பின் இருக்க வேண்டும்.', lvBadTimes: 'முடிவு நேரம் தொடக்க நேரத்துக்குப் பின் இருக்க வேண்டும்.' })
Object.assign(en, { lvTapView: 'Tap to see details', lvWho: 'Staff', lvWhen: 'When', lvStatus: 'Status', lvNoteShort: 'Admin note', lvAsked: 'Requested on' })
Object.assign(ta, { lvTapView: 'விவரம் காண தொடவும்', lvWho: 'ஊழியர்', lvWhen: 'எப்போது', lvStatus: 'நிலை', lvNoteShort: 'நிர்வாகி குறிப்பு', lvAsked: 'கேட்ட நாள்' })

// Text size labels (21 Dec)
Object.assign(en, { textSize: 'Text size', tsSmall: 'Small', tsNormal: 'Normal', tsLarge: 'Large', tsXl: 'Extra large', textSizeHint: 'Makes all text in the app bigger or smaller. Saved on this device.' })
Object.assign(ta, { textSize: 'எழுத்து அளவு', tsSmall: 'சிறியது', tsNormal: 'இயல்பு', tsLarge: 'பெரியது', tsXl: 'மிகப் பெரியது', textSizeHint: 'செயலியின் எல்லா எழுத்துகளையும் பெரிதாக்கும் அல்லது சிறிதாக்கும். இந்தச் சாதனத்தில் சேமிக்கப்படும்.' })

// Notifications (22 Dec)
Object.assign(en, { dailySummary: 'Daily summary', ntTitle: 'Notifications', ntNone: 'Nothing new right now.', ntReadAll: 'Mark all read', ntMinimise: 'Make smaller',
  ntOverdue: 'Overdue', ntSoon: 'Due soon', ntIncident: 'New incident', ntClaim: 'Claim to review', ntLeave: 'Leave request', ntLeaveDone: 'Your leave request',
  ntDevice: 'Alerts on this device', ntDeviceHint: 'Shows a pop-up while Hearthline is open.', ntDeviceOn: 'Turn on', ntDeviceOff: 'Turn off', ntBlocked: 'Blocked in the browser settings' })
Object.assign(ta, { dailySummary: 'தினசரி சுருக்கம்', ntTitle: 'அறிவிப்புகள்', ntNone: 'இப்போது புதிதாக எதுவும் இல்லை.', ntReadAll: 'எல்லாம் படித்தேன்', ntMinimise: 'சிறிதாக்கு',
  ntOverdue: 'தாமதம்', ntSoon: 'விரைவில்', ntIncident: 'புதிய சம்பவம்', ntClaim: 'பரிசீலிக்க வேண்டிய கோரிக்கை', ntLeave: 'விடுப்பு கோரிக்கை', ntLeaveDone: 'உங்கள் விடுப்பு கோரிக்கை',
  ntDevice: 'இந்த சாதனத்தில் அறிவிப்பு', ntDeviceHint: 'Hearthline திறந்திருக்கும் போது காட்டும்.', ntDeviceOn: 'இயக்கு', ntDeviceOff: 'நிறுத்து', ntBlocked: 'உலாவி அமைப்பில் தடுக்கப்பட்டுள்ளது' })
Object.assign(en, { pNone: 'None today.' })
Object.assign(ta, { pNone: 'இன்று எதுவும் இல்லை.' })
