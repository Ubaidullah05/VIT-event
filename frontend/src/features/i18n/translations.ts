import type { AppLanguage } from "./types";

export interface AppTranslations {
  common: {
    appName: string;
    english: string;
    tamil: string;
    hindi: string;
    changeLanguage: string;
    chooseLanguage: string;
    languageHint: string;
    languageModalNote: string;
    close: string;
    selected: string;
    listen: string;
    listenAll: string;
    stop: string;
    play: string;
    pause: string;
    resume: string;
    replay: string;
    preparingAudio: string;
    generatedAudioLabel: string;
    deviceAudioLabel: string;
    audioProgressLabel: string;
    closeAudio: string;
    morning: string;
    midday: string;
    evening: string;
    bedtime: string;
    timeUnstated: string;
    beforeFood: string;
    withFood: string;
    afterFood: string;
    anytimeFood: string;
    checkFoodTiming: string;
    noFoodRequirement: string;
    tabletSingular: string;
    tabletPlural: string;
    capsuleSingular: string;
    capsulePlural: string;
    daySingular: string;
    dayPlural: string;
    pharmacist: string;
    caregiver: string;
  };
  nav: {
    brandSub: string;
    patientMedicines: string;
    staffPortal: string;
    logOut: string;
    signUp: string;
    staffLogin: string;
    visualPlanBarTitle: string;
    independentUseCheck: string;
    backToStaffPortal: string;
    syntheticDemoTitle: string;
    syntheticDemoDesc: string;
  };
  patientHome: {
    heroTitle: string;
    heroSub: string;
    phoneLabel: string;
    phonePlaceholder: string;
    checking: string;
    viewMyMedicines: string;
    localDemoPrefix: string;
    localDemoOr: string;
    phoneValidationError: string;
    loadError: string;
    languageCardTitle: string;
    languageCardHint: string;
    signedInAs: string;
    pharmacistDesc: string;
    caregiverDesc: string;
    openStaffPortal: string;
    staffQuestionTitle: string;
    staffQuestionDesc: string;
    signUpNewUser: string;
    loginStaff: string;
    noPlansTitlePrefix: string;
    noPlansHint: string;
    showingPrefix: string;
    approvedPlanSingular: string;
    approvedPlanPlural: string;
    showingFor: string;
    approvedMedicinePlan: string;
    approvedByPrefix: string;
    pharmacistApproved: string;
    openVisualPlan: string;
    durationLabel: string;
    noteLabel: string;
    caregiverRoleTitle: string;
    caregiverRoleDesc: string;
    pharmacistRoleTitle: string;
    pharmacistRoleDesc: string;
    listenDisclaimer: string;
  };
  auth: {
    loginTitle: string;
    signupTitle: string;
    subtitle: string;
    loginTab: string;
    signupTab: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    roleLabel: string;
    caregiverRoleSub: string;
    pharmacistRoleSub: string;
    phoneLabel: string;
    phonePlaceholder: string;
    passwordLabel: string;
    passwordPlaceholderSignup: string;
    passwordPlaceholderLogin: string;
    demoNote: string;
    localDemoAccounts: string;
    submitSignup: string;
    submitLogin: string;
    submitting: string;
    invalidPhone: string;
    invalidName: string;
    invalidPassword: string;
    enterPassword: string;
    authFailed: string;
  };
  patientGuide: {
    guardBrandTitle: string;
    guardBrandSub: string;
    backToStaffWorkflow: string;
    approvedRequiredTitle: string;
    approvedRequiredBody: string;
    currentStatus: string;
    topbarTitle: string;
    topbarSub: string;
    visualPlanHandoff: string;
    staffWorkflowBtn: string;
    showStaffView: string;
    patientTab: string;
    staffTab: string;
    hideStaffChrome: string;
    facilitatorControls: string;
    targetPackage: string;
    rowPrefix: string;
    markUnable: string;
    resetObservation: string;
    assistancePlaceholder: string;
    recordExplanation: string;
    doNotCoachHint: string;
    voiceSupportAria: string;
    summaryDisclaimerTitle: string;
    summaryDisclaimerBody: string;
    planIdVersion: string;
    demoSessionId: string;
    targetMedicine: string;
    completionTime: string;
    sessionInProgress: string;
    staffAssistance: string;
    noneRecorded: string;
    yesLoggedPrefix: string;
    yesLoggedSuffix: string;
    optionalVoiceSupport: string;
    voiceUsedPrefix: string;
    voiceNotUsed: string;
    colTask: string;
    colResult: string;
    colInputVsExpected: string;
    colTimestamp: string;
    taskMedicineMatch: string;
    taskQuantity: string;
    taskTiming: string;
    taskFoodRelation: string;
    notApplicableFood: string;
    skippedFoodReason: string;
    selectedLabel: string;
    expectedLabel: string;
    loggedExplanationsTitle: string;
    backendPersistence: string;
    submittingToBackend: string;
    retrySubmit: string;
    submitObservation: string;
    savedByBackend: string;
    notSavedToBackend: string;
    inspectJsonSummary: string;
    statusCompleted: string;
    statusFirstTryCorrect: string;
    statusFirstTryIncorrect: string;
    statusPending: string;
    statusUnable: string;
  };
  visualPlan: {
    eyebrow: string;
    title: string;
    heroCopy: string;
    demoScenariosTitle: string;
    demoScenariosDesc: string;
    generationGateTitle: string;
    generationGateDesc: string;
    gateOkTitle: string;
    gateOkBodyPrefix: string;
    gateOkVersion: string;
    gateOkBodySuffix: string;
    gateBlockedTitle: string;
    staffSummaryTitle: string;
    staffSummaryDesc: string;
    colMarker: string;
    colMedicineId: string;
    colDose: string;
    colSchedule: string;
    colDuration: string;
    chartPreviewTitle: string;
    chartPreviewDesc: string;
    downloadChartSvg: string;
    downloadChartPng: string;
    downloadChartPdf: string;
    stickersTitle: string;
    stickersDesc: string;
    printStickers: string;
    downloadStickersSvg: string;
    downloadStickersPng: string;
    downloadStickersPdf: string;
    physicalDemoTitle: string;
    physicalDemoDesc: string;
    demoPackagePrefix: string;
    markerLabel: string;
    safetyNoteTitle: string;
    safetyNoteBody: string;
    statusValidating: string;
    statusExportedSuffix: string;
    statusPrinted: string;
    nothingToExport: string;
    nothingToPrint: string;
  };
  staffWorkflow: {
    topbarTitle: string;
    topbarSub: string;
    signInRequiredTitle: string;
    signInRequiredBody: string;
    signInSignUpBtn: string;
    signedInAs: string;
    pharmacistPerms: string;
    caregiverPerms: string;
    checkingBackend: string;
    backendConnected: string;
    backendRoutesTo: string;
    backendOffline: string;
    localDemoActive: string;
    startBackendHint: string;
    retryBackend: string;
    enableDemoMode: string;
    disableDemoMode: string;
    stepUpload: string;
    stepExtract: string;
    stepReview: string;
    stepEdit: string;
    stepVerify: string;
    stepApprove: string;
    stepVisualPlan: string;
    uploadCardTitle: string;
    patientPhoneLabel: string;
    patientPhonePlaceholder: string;
    patientPhoneHint: string;
    patientNameLabel: string;
    patientNamePlaceholder: string;
    dropzonePrompt: string;
    dropzoneFormats: string;
    browseFiles: string;
    runExtraction: string;
    extracting: string;
    samplePresetsTitle: string;
    reviewSectionTitle: string;
    addMedicine: string;
    saveDraft: string;
    verifyPlan: string;
    approvePlan: string;
    openVisualPlanBtn: string;
    savedPrescriptionsTitle: string;
    noSavedPrescriptions: string;
    refreshList: string;
    loadPrescription: string;
  };
}

export const TRANSLATIONS: Record<AppLanguage, AppTranslations> = {
  en: {
    common: {
      appName: "PictaDose",
      english: "English",
      tamil: "Tamil",
      hindi: "Hindi",
      changeLanguage: "Change language",
      chooseLanguage: "Choose your language",
      languageHint: "Select English, Tamil, or Hindi to translate texts and voice instructions across the prototype.",
      languageModalNote: "Prototype texts and patient voice instructions switch immediately across screens. Medical names stay unchanged as written on the prescription.",
      close: "Close",
      selected: "Selected",
      listen: "Listen",
      listenAll: "Listen to all",
      stop: "Stop",
      play: "Play",
      pause: "Pause",
      resume: "Resume",
      replay: "Replay",
      preparingAudio: "Preparing spoken audio…",
      generatedAudioLabel: "Generated voice (Gemini TTS)",
      deviceAudioLabel: "Device voice",
      audioProgressLabel: "Spoken audio progress",
      closeAudio: "Close audio player",
      morning: "Morning",
      midday: "Midday",
      evening: "Evening",
      bedtime: "Bedtime",
      timeUnstated: "Time unstated",
      beforeFood: "Before food",
      withFood: "With food",
      afterFood: "After food",
      anytimeFood: "Anytime (food optional)",
      checkFoodTiming: "Check food timing",
      noFoodRequirement: "No food requirement",
      tabletSingular: "tablet",
      tabletPlural: "tablets",
      capsuleSingular: "capsule",
      capsulePlural: "capsules",
      daySingular: "day",
      dayPlural: "days",
      pharmacist: "Pharmacist",
      caregiver: "Caregiver",
    },
    nav: {
      brandSub: "Patient Medicine Schedule & Caregiver / Pharmacist Portal",
      patientMedicines: "Patient Medicines",
      staffPortal: "Staff Portal",
      logOut: "Log Out",
      signUp: "Sign Up",
      staffLogin: "Pharmacist / Caregiver Login",
      visualPlanBarTitle: "Visual Medication Plan & Package Labels",
      independentUseCheck: "Independent-Use Check",
      backToStaffPortal: "Back to Staff Portal",
      syntheticDemoTitle: "Synthetic Demo Approved Plan Active:",
      syntheticDemoDesc: "Running independent-use guide with a synthetic 2-medicine approved plan.",
    },
    patientHome: {
      heroTitle: "Check Your Medicines & Daily Timings",
      heroSub: "No login required. Enter your phone number below to view medicines and timings approved by your pharmacist.",
      phoneLabel: "Patient phone number",
      phonePlaceholder: "Enter phone number (e.g. 9876543210)",
      checking: "Checking…",
      viewMyMedicines: "View My Medicines",
      localDemoPrefix: "Local Demo Mode active: try sample phone 9876543210",
      localDemoOr: "or upload and approve a prescription as a Pharmacist.",
      phoneValidationError: "Enter the 10 to 15 digit phone number your pharmacy or caregiver registered.",
      loadError: "Could not load medicines for this phone number.",
      languageCardTitle: "Language / மொழி / भाषा",
      languageCardHint: "Switch prototype text and spoken medicine audio between English, Tamil, and Hindi.",
      signedInAs: "Signed in as",
      pharmacistDesc: "You can upload prescriptions with a patient phone number, verify, and approve plans.",
      caregiverDesc: "You can upload prescriptions with a patient phone number and save tablet details for pharmacist review.",
      openStaffPortal: "Open Staff Prescription Portal",
      staffQuestionTitle: "Are you a Pharmacist or Caregiver?",
      staffQuestionDesc: "Sign up as a new user or log in if you already have an account to upload prescriptions and tablet schedules for a patient's number.",
      signUpNewUser: "Sign Up (New User)",
      loginStaff: "Login (Pharmacist / Caregiver)",
      noPlansTitlePrefix: "No pharmacist-approved medicines found for",
      noPlansHint: "If your caregiver or pharmacy just uploaded a prescription, ask a Pharmacist to verify and approve it so it appears here.",
      showingPrefix: "Showing",
      approvedPlanSingular: "approved prescription",
      approvedPlanPlural: "approved prescriptions",
      showingFor: "for",
      approvedMedicinePlan: "Approved Medicine Plan",
      approvedByPrefix: "Approved by",
      pharmacistApproved: "Pharmacist approved",
      openVisualPlan: "Open Text-Free Visual Plan",
      durationLabel: "Duration:",
      noteLabel: "Note:",
      caregiverRoleTitle: "Caregiver Role",
      caregiverRoleDesc: "Enters the patient's phone number, uploads the prescription, and saves tablet details as a draft.",
      pharmacistRoleTitle: "Pharmacist Role",
      pharmacistRoleDesc: "Reviews, verifies, and approves prescriptions so patients can safely view their medicines and timings.",
      listenDisclaimer: "Tap Listen to hear approved medicine instructions in English, Tamil, or Hindi.",
    },
    auth: {
      loginTitle: "Staff Login (Pharmacist / Caregiver)",
      signupTitle: "Create Staff Account",
      subtitle: "Patients do not need an account — they only enter their phone number on the home screen.",
      loginTab: "Login",
      signupTab: "Sign Up",
      fullNameLabel: "Full Name",
      fullNamePlaceholder: "e.g. Dr. Ananya / Karthik",
      roleLabel: "Role",
      caregiverRoleSub: "Upload & enter tablet details",
      pharmacistRoleSub: "Verify & approve plans",
      phoneLabel: "Phone Number",
      phonePlaceholder: "10–15 digit phone number",
      passwordLabel: "Password",
      passwordPlaceholderSignup: "At least 8 characters",
      passwordPlaceholderLogin: "Enter your password",
      demoNote: "Demo accounts: Pharmacist 9111111111 / pharmacist123 • Caregiver 9222222222 / caregiver123",
      localDemoAccounts: "Local Demo Mode: demo accounts work offline too.",
      submitSignup: "Create Account",
      submitLogin: "Log In",
      submitting: "Please wait…",
      invalidPhone: "Please enter a valid 10 to 15 digit phone number.",
      invalidName: "Please enter your full name (at least 2 characters).",
      invalidPassword: "Password must be at least 8 characters long.",
      enterPassword: "Please enter your password.",
      authFailed: "Authentication failed. Please check your details.",
    },
    patientGuide: {
      guardBrandTitle: "PictaDose — Patient Independent-Use Demonstration",
      guardBrandSub: "Member 5 · Comprehension Check & Voice Support",
      backToStaffWorkflow: "Back to Staff Workflow",
      approvedRequiredTitle: "Approved Prescription Required:",
      approvedRequiredBody: "The patient independent-use check can only run on a backend-approved prescription with whole-unit doses and explicit schedule times.",
      currentStatus: "Current status:",
      topbarTitle: "PictaDose — Can You Follow This Plan?",
      topbarSub: "Independent-Use Teach-Back & Optional Voice Support (Demo Observation)",
      visualPlanHandoff: "Visual Plan Handoff",
      staffWorkflowBtn: "Staff Workflow",
      showStaffView: "Staff View",
      patientTab: "Patient View (Text-Free)",
      staffTab: "Staff Summary & Submit",
      hideStaffChrome: "Hide Staff Chrome (Pure Patient Screen)",
      facilitatorControls: "Facilitator Controls:",
      targetPackage: "Target package",
      rowPrefix: "Row",
      markUnable: "Mark Task Unable to Complete",
      resetObservation: "Reset Observation",
      assistancePlaceholder: "Optional note if staff explained a symbol...",
      recordExplanation: "Record Staff Explanation",
      doNotCoachHint: "Do not coach before first attempt. First attempt locks automatically on tap.",
      voiceSupportAria: "Optional English, Tamil, and Hindi voice playback",
      summaryDisclaimerTitle: "Usability Demonstration Observation Only:",
      summaryDisclaimerBody: "This prototype teach-back records only what was observed during a demonstration session. Do not mark any participant as safe or clinically compliant, and do not treat this check as clinical evidence.",
      planIdVersion: "Plan ID & Version",
      demoSessionId: "Demo Session ID",
      targetMedicine: "Target Medicine",
      completionTime: "Completion Time",
      sessionInProgress: "Session still in progress",
      staffAssistance: "Staff Assistance",
      noneRecorded: "None recorded",
      yesLoggedPrefix: "Yes (",
      yesLoggedSuffix: " logged)",
      optionalVoiceSupport: "Optional Voice Support",
      voiceUsedPrefix: "Used",
      voiceNotUsed: "Not used",
      colTask: "Comprehension Task",
      colResult: "First-Attempt Result",
      colInputVsExpected: "First-Attempt Input vs Expected",
      colTimestamp: "Timestamp",
      taskMedicineMatch: "1. Which medicine? (Package-to-chart match)",
      taskQuantity: "2. How much? (Whole-unit pictograms)",
      taskTiming: "3. When? (Time-of-day pictograms)",
      taskFoodRelation: "4. Food relation (Explicitly prescribed)",
      notApplicableFood: "Not applicable (none in prescription)",
      skippedFoodReason: "Skipped automatically (no explicit food cue)",
      selectedLabel: "Selected:",
      expectedLabel: "Expected:",
      loggedExplanationsTitle: "Logged Staff Symbol Explanations",
      backendPersistence: "Backend Persistence:",
      submittingToBackend: "Submitting to Backend…",
      retrySubmit: "Retry Backend Submit",
      submitObservation: "Submit Observation to Backend",
      savedByBackend: "Saved by Backend:",
      notSavedToBackend: "Not Saved to Backend:",
      inspectJsonSummary: "Inspect exact JSON payload for POST /api/comprehension/submit",
      statusCompleted: "Completed",
      statusFirstTryCorrect: "First try: Correct",
      statusFirstTryIncorrect: "First try: Incorrect",
      statusPending: "Pending",
      statusUnable: "Unable to complete",
    },
    visualPlan: {
      eyebrow: "PictaDose · VIT Unscripted · Track 02",
      title: "Text-free visual medication plan",
      heroCopy: "Staff tools below may use words. The white artwork frames and the printed package stickers contain only pictograms, shapes, patterns, and lines — no text, numbers, names or dates.",
      demoScenariosTitle: "Demo scenarios",
      demoScenariosDesc: "Switch between an approved plan and blocked inputs. Blocked inputs never produce patient artwork.",
      generationGateTitle: "Generation gate",
      generationGateDesc: "A plan is generated only from an approved, current prescription whose structured data can be shown unambiguously.",
      gateOkTitle: "Approved and current — plan generated.",
      gateOkBodyPrefix: "Plan",
      gateOkVersion: "version",
      gateOkBodySuffix: "Identity markers are stable for this version.",
      gateBlockedTitle: "Plan generation blocked.",
      staffSummaryTitle: "Staff summary",
      staffSummaryDesc: "Text is allowed here. Medicine names stay on the staff side and on the legitimate pharmacy label; the marker is only an additional matching aid.",
      colMarker: "Marker",
      colMedicineId: "Medicine ID",
      colDose: "Dose",
      colSchedule: "Schedule",
      colDuration: "Duration",
      chartPreviewTitle: "Patient chart preview",
      chartPreviewDesc: "Everything inside the white frame is exported artwork. It contains no words, letters, numbers, names or dates.",
      downloadChartSvg: "Download chart SVG",
      downloadChartPng: "Download chart PNG",
      downloadChartPdf: "Download chart PDF",
      stickersTitle: "Matching package stickers",
      stickersDesc: "The sticker uses exactly the same shape, colour and pattern as the chart row. The marker is assigned by the system and attached by the pharmacist or caregiver.",
      printStickers: "Print sticker sheet",
      downloadStickersSvg: "Download stickers SVG",
      downloadStickersPng: "Download stickers PNG",
      downloadStickersPdf: "Download stickers PDF",
      physicalDemoTitle: "Physical matching demo",
      physicalDemoDesc: "Two synthetic packages carry different PictaDose stickers. Match them to the same symbols in the chart. The marker is never based on how a tablet or capsule actually looks.",
      demoPackagePrefix: "Demo package",
      markerLabel: "marker",
      safetyNoteTitle: "Safety distinction:",
      safetyNoteBody: "PictaDose markers are newly assigned matching aids, not medicine identifiers. They must never be inferred from a tablet or capsule's real colour, shape, imprint or appearance.",
      statusValidating: "Validating text-free source before export…",
      statusExportedSuffix: "exported after zero-text validation.",
      statusPrinted: "Sticker sheet sent to print after zero-text validation.",
      nothingToExport: "There is nothing to export.",
      nothingToPrint: "There is nothing to print.",
    },
    staffWorkflow: {
      topbarTitle: "PictaDose — Staff Prescription Review",
      topbarSub: "Verify extracted instructions before generating a text-free patient plan",
      signInRequiredTitle: "Staff Sign-In Required:",
      signInRequiredBody: "Sign in or sign up as a Pharmacist or Caregiver from the top-right corner to upload prescriptions and save tablet details.",
      signInSignUpBtn: "Sign In / Sign Up",
      signedInAs: "Signed in as",
      pharmacistPerms: "Full permissions: upload, enter patient phone, extract, edit, verify, and approve prescriptions.",
      caregiverPerms: "Caregiver permissions: upload prescriptions, enter patient phone & tablet details, and save drafts. A Pharmacist must verify and approve before patients can view them.",
      checkingBackend: "Checking backend API (/api/health)…",
      backendConnected: "Backend API connected",
      backendRoutesTo: "requests route to /api/prescriptions/*.",
      backendOffline: "Backend API offline",
      localDemoActive: "Local Demo Mode is active — extraction and approval are simulated locally and labelled Demo Mode.",
      startBackendHint: "Start the backend server or enable Local Demo Mode to preview the workflow.",
      retryBackend: "Retry Backend",
      enableDemoMode: "Enable Local Demo Mode",
      disableDemoMode: "Disable Demo Mode",
      stepUpload: "Upload Prescription",
      stepExtract: "AI Extraction",
      stepReview: "Staff Review",
      stepEdit: "Edit Medicines",
      stepVerify: "Verify Plan",
      stepApprove: "Approve Plan",
      stepVisualPlan: "Visual Plan",
      uploadCardTitle: "1. Patient Info & Upload Prescription",
      patientPhoneLabel: "Patient Phone Number",
      patientPhonePlaceholder: "10–15 digits (e.g. 9876543210)",
      patientPhoneHint: "Links approved medicines so the patient sees them on the starting screen.",
      patientNameLabel: "Patient Name (optional)",
      patientNamePlaceholder: "e.g. Demo Patient",
      dropzonePrompt: "Select or drop a prescription image or PDF",
      dropzoneFormats: "Accepted formats: PNG, JPG, WEBP, PDF (max 15 MB)",
      browseFiles: "Browse Files",
      runExtraction: "Run Extraction",
      extracting: "Extracting…",
      samplePresetsTitle: "Or try a synthetic sample prescription",
      reviewSectionTitle: "2. Review & Edit Extracted Medicines",
      addMedicine: "Add Medicine",
      saveDraft: "Save Draft",
      verifyPlan: "Mark Verified",
      approvePlan: "Approve Plan",
      openVisualPlanBtn: "Open Text-Free Visual Plan",
      savedPrescriptionsTitle: "Saved Prescriptions",
      noSavedPrescriptions: "No saved prescriptions yet.",
      refreshList: "Refresh",
      loadPrescription: "Open",
    },
  },

  ta: {
    common: {
      appName: "PictaDose",
      english: "ஆங்கிலம் (English)",
      tamil: "தமிழ்",
      hindi: "இந்தி (Hindi)",
      changeLanguage: "மொழியை மாற்று",
      chooseLanguage: "உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்",
      languageHint: "முழு முன்மாதிரி உரைகளையும் குரல் வழிமுறைகளையும் ஆங்கிலம், தமிழ் அல்லது இந்திக்கு மாற்றவும்.",
      languageModalNote: "முன்மாதிரியின் அனைத்துத் திரைகளிலும் உரையும் நோயாளர் குரல் வழிமுறைகளும் உடனடியாக மாறும். மருந்துப் பெயர்கள் மருந்துச்சீட்டில் உள்ளவாறே இருக்கும்.",
      close: "மூடு",
      selected: "தேர்ந்தெடுக்கப்பட்டது",
      listen: "கேளுங்கள்",
      listenAll: "அனைத்தையும் கேளுங்கள்",
      stop: "நிறுத்து",
      play: "இயக்கு",
      pause: "இடைநிறுத்து",
      resume: "தொடர்",
      replay: "மீண்டும் இயக்கு",
      preparingAudio: "குரல் ஒலி தயாராகிறது…",
      generatedAudioLabel: "உருவாக்கப்பட்ட குரல் (Gemini TTS)",
      deviceAudioLabel: "சாதனக் குரல்",
      audioProgressLabel: "குரல் ஒலி முன்னேற்றம்",
      closeAudio: "ஒலி இயக்கியை மூடு",
      morning: "காலை",
      midday: "மதியம்",
      evening: "மாலை",
      bedtime: "இரவு உறங்கும் முன்",
      timeUnstated: "நேரம் குறிப்பிடப்படவில்லை",
      beforeFood: "உணவுக்கு முன்",
      withFood: "உணவுடன்",
      afterFood: "உணவுக்குப் பின்",
      anytimeFood: "எப்போது வேண்டுமானாலும் (உணவு கட்டாயமில்லை)",
      checkFoodTiming: "உணவு நேரத்தைச் சரிபார்க்கவும்",
      noFoodRequirement: "உணவு நிபந்தனை இல்லை",
      tabletSingular: "மாத்திரை",
      tabletPlural: "மாத்திரைகள்",
      capsuleSingular: "கேப்சூல்",
      capsulePlural: "கேப்சூல்கள்",
      daySingular: "நாள்",
      dayPlural: "நாட்கள்",
      pharmacist: "மருந்தாளர்",
      caregiver: "பராமரிப்பாளர்",
    },
    nav: {
      brandSub: "நோயாளர் மருந்து அட்டவணை & பராமரிப்பாளர் / மருந்தாளர் தளம்",
      patientMedicines: "நோயாளர் மருந்துகள்",
      staffPortal: "பணியாளர் தளம்",
      logOut: "வெளியேறு",
      signUp: "பதிவு செய்",
      staffLogin: "மருந்தாளர் / பராமரிப்பாளர் உள்நுழைவு",
      visualPlanBarTitle: "பட வடிவ மருந்து அட்டவணை & பாக்கெட் லேபிள்கள்",
      independentUseCheck: "தனித்துப் பயன்படுத்தும் சோதனை",
      backToStaffPortal: "பணியாளர் தளத்திற்குத் திரும்பு",
      syntheticDemoTitle: "மாதிரி அங்கீகரிக்கப்பட்ட திட்டம் செயல்பாட்டில்:",
      syntheticDemoDesc: "2 மாதிரி மருந்துகள் கொண்ட அங்கீகரிக்கப்பட்ட திட்டத்துடன் சோதனை இயங்குகிறது.",
    },
    patientHome: {
      heroTitle: "உங்கள் மருந்துகள் மற்றும் தினசரி நேரங்களைப் பார்க்கவும்",
      heroSub: "உள்நுழைவு தேவையில்லை. உங்கள் மருந்தாளர் அங்கீகரித்த மருந்துகளையும் நேரங்களையும் பார்க்க கீழே தொலைபேசி எண்ணை உள்ளிடவும்.",
      phoneLabel: "நோயாளர் தொலைபேசி எண்",
      phonePlaceholder: "தொலைபேசி எண்ணை உள்ளிடவும் (எ.கா. 9876543210)",
      checking: "சரிபார்க்கிறது…",
      viewMyMedicines: "என் மருந்துகளைப் பார்",
      localDemoPrefix: "உள்ளூர் டெமோ முறை: மாதிரி எண் 9876543210 முயற்சிக்கவும்",
      localDemoOr: "அல்லது மருந்தாளராக ஒரு மருந்துச்சீட்டைப் பதிவேற்றி அங்கீகரிக்கவும்.",
      phoneValidationError: "மருந்தகம் அல்லது பராமரிப்பாளர் பதிவு செய்த 10 முதல் 15 இலக்க தொலைபேசி எண்ணை உள்ளிடவும்.",
      loadError: "இந்தத் தொலைபேசி எண்ணுக்கான மருந்துகளை ஏற்ற முடியவில்லை.",
      languageCardTitle: "மொழி தேர்வு / Language / भाषा",
      languageCardHint: "முன்மாதிரியின் உரை மற்றும் குரல் வழிமுறைகளை தமிழ், இந்தி அல்லது ஆங்கிலத்திற்கு மாற்றவும்.",
      signedInAs: "உள்நுழைந்தவர்:",
      pharmacistDesc: "நோயாளர் தொலைபேசி எண்ணுடன் மருந்துச்சீட்டுகளைப் பதிவேற்றலாம், சரிபார்க்கலாம் மற்றும் அங்கீகரிக்கலாம்.",
      caregiverDesc: "நோயாளர் தொலைபேசி எண்ணுடன் மருந்துச்சீட்டுகளைப் பதிவேற்றி மருந்தாளர் பார்வைக்கு சேமிக்கலாம்.",
      openStaffPortal: "பணியாளர் மருந்துச்சீட்டு தளத்தைத் திற",
      staffQuestionTitle: "நீங்கள் மருந்தாளரா அல்லது பராமரிப்பாளரா?",
      staffQuestionDesc: "நோயாளரின் எண்ணுக்கு மருந்துச்சீட்டுகளையும் மாத்திரை அட்டவணையையும் பதிவேற்ற புதிய கணக்கு தொடங்கவும் அல்லது உள்நுழையவும்.",
      signUpNewUser: "புதிய பதிவு (Sign Up)",
      loginStaff: "உள்நுழைவு (மருந்தாளர் / பராமரிப்பாளர்)",
      noPlansTitlePrefix: "மருந்தாளர் அங்கீகரித்த மருந்துகள் எதுவும் இல்லை:",
      noPlansHint: "உங்கள் பராமரிப்பாளர் அல்லது மருந்தகம் இப்போதுதான் மருந்துச்சீட்டைப் பதிவேற்றியிருந்தால், அதை அங்கீகரிக்க மருந்தாளரிடம் கேட்கவும்.",
      showingPrefix: "காண்பிக்கப்படுவது:",
      approvedPlanSingular: "அங்கீகரிக்கப்பட்ட மருந்துச்சீட்டு",
      approvedPlanPlural: "அங்கீகரிக்கப்பட்ட மருந்துச்சீட்டுகள்",
      showingFor: "எண்:",
      approvedMedicinePlan: "அங்கீகரிக்கப்பட்ட மருந்துத் திட்டம்",
      approvedByPrefix: "அங்கீகரித்தவர்:",
      pharmacistApproved: "மருந்தாளர் அங்கீகரித்தது",
      openVisualPlan: "எழுத்தில்லா படத் திட்டத்தைத் திற",
      durationLabel: "கால அளவு:",
      noteLabel: "குறிப்பு:",
      caregiverRoleTitle: "பராமரிப்பாளர் பணி",
      caregiverRoleDesc: "நோயாளரின் தொலைபேசி எண்ணை உள்ளிட்டு, மருந்துச்சீட்டைப் பதிவேற்றி, மாத்திரை விவரங்களை வரைவாகச் சேமிப்பார்.",
      pharmacistRoleTitle: "மருந்தாளர் பணி",
      pharmacistRoleDesc: "நோயாளர்கள் பாதுகாப்பாகப் பார்க்கும் முன் மருந்துச்சீட்டுகளைச் சரிபார்த்து அங்கீகரிப்பார்.",
      listenDisclaimer: "தமிழ், இந்தி அல்லது ஆங்கிலத்தில் மருந்து வழிமுறைகளைக் கேட்க 'கேளுங்கள்' என்பதைத் தட்டவும்.",
    },
    auth: {
      loginTitle: "பணியாளர் உள்நுழைவு (மருந்தாளர் / பராமரிப்பாளர்)",
      signupTitle: "பணியாளர் கணக்கு உருவாக்கு",
      subtitle: "நோயாளர்களுக்கு கணக்கு தேவையில்லை — முகப்புத் திரையில் தொலைபேசி எண்ணை மட்டுமே உள்ளிட வேண்டும்.",
      loginTab: "உள்நுழைவு",
      signupTab: "புதிய பதிவு",
      fullNameLabel: "முழுப் பெயர்",
      fullNamePlaceholder: "எ.கா. டாக்டர் அனன்யா / கார்த்திக்",
      roleLabel: "பதவி",
      caregiverRoleSub: "பதிவேற்றி மாத்திரை விவரம் சேர்க்க",
      pharmacistRoleSub: "சரிபார்த்து திட்டத்தை அங்கீகரிக்க",
      phoneLabel: "தொலைபேசி எண்",
      phonePlaceholder: "10–15 இலக்க தொலைபேசி எண்",
      passwordLabel: "கடவுச்சொல்",
      passwordPlaceholderSignup: "குறைந்தது 8 எழுத்துகள்",
      passwordPlaceholderLogin: "உங்கள் கடவுச்சொல்லை உள்ளிடவும்",
      demoNote: "மாதிரி கணக்குகள்: மருந்தாளர் 9111111111 / pharmacist123 • பராமரிப்பாளர் 9222222222 / caregiver123",
      localDemoAccounts: "உள்ளூர் டெமோ முறை: இணையம் இல்லாமலும் மாதிரி கணக்குகள் செயல்படும்.",
      submitSignup: "கணக்கு உருவாக்கு",
      submitLogin: "உள்நுழைக",
      submitting: "காத்திருக்கவும்…",
      invalidPhone: "செல்லுபடியாகும் 10 முதல் 15 இலக்க தொலைபேசி எண்ணை உள்ளிடவும்.",
      invalidName: "உங்கள் முழுப் பெயரை உள்ளிடவும் (குறைந்தது 2 எழுத்துகள்).",
      invalidPassword: "கடவுச்சொல் குறைந்தது 8 எழுத்துகள் இருக்க வேண்டும்.",
      enterPassword: "உங்கள் கடவுச்சொல்லை உள்ளிடவும்.",
      authFailed: "உள்நுழைவு தோல்வியடைந்தது. விவரங்களைச் சரிபார்க்கவும்.",
    },
    patientGuide: {
      guardBrandTitle: "PictaDose — நோயாளர் தனித்துப் பயன்படுத்தும் செயல்விளக்கம்",
      guardBrandSub: "பிரிவு 5 · புரிதல் சோதனை & குரல் உதவி",
      backToStaffWorkflow: "பணியாளர் தளத்திற்குத் திரும்பு",
      approvedRequiredTitle: "அங்கீகரிக்கப்பட்ட மருந்துச்சீட்டு தேவை:",
      approvedRequiredBody: "முழு அளவு மாத்திரைகள் மற்றும் தெளிவான நேரங்கள் கொண்ட மருந்தாளர் அங்கீகரித்த திட்டத்தில் மட்டுமே இந்தச் சோதனை இயங்கும்.",
      currentStatus: "தற்போதைய நிலை:",
      topbarTitle: "PictaDose — இந்தத் திட்டத்தைப் பின்பற்ற முடியுமா?",
      topbarSub: "தனித்துப் பயன்படுத்தும் சோதனை & விருப்ப குரல் உதவி (மாதிரி அவதானிப்பு)",
      visualPlanHandoff: "படத் திட்டம்",
      staffWorkflowBtn: "பணியாளர் தளம்",
      showStaffView: "பணியாளர் பார்வை",
      patientTab: "நோயாளர் பார்வை (எழுத்தில்லாதது)",
      staffTab: "பணியாளர் சுருக்கம் & சமர்ப்பிப்பு",
      hideStaffChrome: "பணியாளர் கட்டுப்பாடுகளை மறை (தூய நோயாளர் திரை)",
      facilitatorControls: "வழிகாட்டி கட்டுப்பாடுகள்:",
      targetPackage: "இலக்கு பாக்கெட்",
      rowPrefix: "வரிசை",
      markUnable: "முடிக்க முடியவில்லை எனக் குறி",
      resetObservation: "மீட்டமை",
      assistancePlaceholder: "குறியீட்டை பணியாளர் விளக்கினால் குறிப்பு எழுதவும்...",
      recordExplanation: "பணியாளர் விளக்கத்தைப் பதிவு செய்",
      doNotCoachHint: "முதல் முயற்சிக்கு முன் சொல்லிக்கொடுக்க வேண்டாம். முதல் தட்டல் தானாகவே பதிவாகும்.",
      voiceSupportAria: "தமிழ், இந்தி மற்றும் ஆங்கில குரல் உதவி",
      summaryDisclaimerTitle: "பயன்பாட்டு செயல்விளக்க அவதானிப்பு மட்டுமே:",
      summaryDisclaimerBody: "இந்தச் சோதனை செயல்விளக்கத்தின் போது கவனிக்கப்பட்டதை மட்டுமே பதிவு செய்கிறது. இதை மருத்துவப் பாதுகாப்புச் சான்றாகக் கருத வேண்டாம்.",
      planIdVersion: "திட்ட எண் & பதிப்பு",
      demoSessionId: "மாதிரி அமர்வு எண்",
      targetMedicine: "இலக்கு மருந்து",
      completionTime: "முடித்த நேரம்",
      sessionInProgress: "அமர்வு இன்னும் நடைபெறுகிறது",
      staffAssistance: "பணியாளர் உதவி",
      noneRecorded: "பதிவு இல்லை",
      yesLoggedPrefix: "ஆம் (",
      yesLoggedSuffix: " பதிவு)",
      optionalVoiceSupport: "விருப்ப குரல் உதவி",
      voiceUsedPrefix: "பயன்படுத்தப்பட்டது",
      voiceNotUsed: "பயன்படுத்தப்படவில்லை",
      colTask: "புரிதல் பணி",
      colResult: "முதல் முயற்சி முடிவு",
      colInputVsExpected: "தேர்ந்தெடுத்தது / எதிர்பார்த்தது",
      colTimestamp: "நேர முத்திரை",
      taskMedicineMatch: "1. எந்த மருந்து? (பாக்கெட் - அட்டவணை பொருத்தம்)",
      taskQuantity: "2. எவ்வளவு? (முழு அளவுப் படங்கள்)",
      taskTiming: "3. எப்போது? (நேரப் படங்கள்)",
      taskFoodRelation: "4. உணவுத் தொடர்பு (குறிப்பிடப்பட்டிருந்தால்)",
      notApplicableFood: "பொருந்தாது (மருந்துச்சீட்டில் இல்லை)",
      skippedFoodReason: "தானாகத் தவிர்க்கப்பட்டது (உணவுக் குறிப்பு இல்லை)",
      selectedLabel: "தேர்வு:",
      expectedLabel: "எதிர்பார்ப்பு:",
      loggedExplanationsTitle: "பதிவான பணியாளர் குறியீட்டு விளக்கங்கள்",
      backendPersistence: "பின்தளச் சேமிப்பு:",
      submittingToBackend: "பின்தளத்திற்கு அனுப்புகிறது…",
      retrySubmit: "மீண்டும் அனுப்பு",
      submitObservation: "அவதானிப்பைப் பின்தளத்தில் சேமி",
      savedByBackend: "பின்தளத்தில் சேமிக்கப்பட்டது:",
      notSavedToBackend: "பின்தளத்தில் சேமிக்கப்படவில்லை:",
      inspectJsonSummary: "POST /api/comprehension/submit JSON தரவைப் பார்",
      statusCompleted: "முடிந்தது",
      statusFirstTryCorrect: "முதல் முயற்சி: சரி",
      statusFirstTryIncorrect: "முதல் முயற்சி: தவறு",
      statusPending: "நிலுவையில்",
      statusUnable: "முடிக்க முடியவில்லை",
    },
    visualPlan: {
      eyebrow: "PictaDose · VIT Unscripted · Track 02",
      title: "எழுத்தில்லா பட வடிவ மருந்துத் திட்டம்",
      heroCopy: "கீழே உள்ள பணியாளர் கருவிகளில் உரை இருக்கலாம். வெள்ளை சட்டத்திற்குள் உள்ள நோயாளர் படங்களும் பாக்கெட் ஸ்டிக்கர்களும் படங்கள், வடிவங்கள் மற்றும் கோடுகள் மட்டுமே கொண்டிருக்கும் — எழுத்துகளோ எண்களோ இல்லை.",
      demoScenariosTitle: "மாதிரி சூழல்கள்",
      demoScenariosDesc: "அங்கீகரிக்கப்பட்ட திட்டத்திற்கும் தடுக்கப்பட்ட உள்ளீடுகளுக்கும் இடையே மாறவும். தடுக்கப்பட்ட உள்ளீடுகள் நோயாளர் படங்களை உருவாக்காது.",
      generationGateTitle: "உருவாக்க அனுமதி நிலை",
      generationGateDesc: "தெளிவான தரவுகளுடன் அங்கீகரிக்கப்பட்ட நடப்பு மருந்துச்சீட்டிலிருந்து மட்டுமே திட்டம் உருவாக்கப்படும்.",
      gateOkTitle: "அங்கீகரிக்கப்பட்டது — திட்டம் உருவாக்கப்பட்டது.",
      gateOkBodyPrefix: "திட்டம்",
      gateOkVersion: "பதிப்பு",
      gateOkBodySuffix: "இந்தப் பதிப்பிற்கான அடையாளக் குறியீடுகள் நிலையானவை.",
      gateBlockedTitle: "திட்டம் உருவாக்குவது தடுக்கப்பட்டது.",
      staffSummaryTitle: "பணியாளர் சுருக்கம்",
      staffSummaryDesc: "இங்கே உரை அனுமதிக்கப்படுகிறது. மருந்துப் பெயர்கள் பணியாளர் பக்கத்திலும் மருந்தக லேபிளிலும் மட்டுமே இருக்கும்.",
      colMarker: "குறியீடு",
      colMedicineId: "மருந்து ID",
      colDose: "அளவு",
      colSchedule: "நேரம்",
      colDuration: "கால அளவு",
      chartPreviewTitle: "நோயாளர் அட்டவணை மாதிரி",
      chartPreviewDesc: "வெள்ளை சட்டத்திற்குள் உள்ள அனைத்தும் ஏற்றுமதி செய்யப்படும் படம். இதில் எழுத்துகள், எண்கள், பெயர்கள் அல்லது தேதிகள் இல்லை.",
      downloadChartSvg: "அட்டவணை SVG பதிவிறக்கு",
      downloadChartPng: "அட்டவணை PNG பதிவிறக்கு",
      downloadChartPdf: "அட்டவணை PDF பதிவிறக்கு",
      stickersTitle: "பாக்கெட் ஸ்டிக்கர்கள்",
      stickersDesc: "ஸ்டிக்கரும் அட்டவணை வரிசையும் ஒரே வடிவம், நிறம் மற்றும் அமைப்பைக் கொண்டிருக்கும்.",
      printStickers: "ஸ்டிக்கர் தாளை அச்சிடு",
      downloadStickersSvg: "ஸ்டிக்கர் SVG பதிவிறக்கு",
      downloadStickersPng: "ஸ்டிக்கர் PNG பதிவிறக்கு",
      downloadStickersPdf: "ஸ்டிக்கர் PDF பதிவிறக்கு",
      physicalDemoTitle: "நேரடி பாக்கெட் பொருத்த மாதிரி",
      physicalDemoDesc: "இரண்டு மாதிரி பாக்கெட்டுகளில் வெவ்வேறு PictaDose ஸ்டிக்கர்கள் உள்ளன. அவற்றை அட்டவணையில் உள்ள அதே குறியீடுகளுடன் பொருத்தவும்.",
      demoPackagePrefix: "மாதிரி பாக்கெட்",
      markerLabel: "குறியீடு",
      safetyNoteTitle: "பாதுகாப்பு வேறுபாடு:",
      safetyNoteBody: "PictaDose குறியீடுகள் பொருத்த உதவும் புதிய அடையாளங்கள் மட்டுமே; மாத்திரையின் உண்மையான நிறம் அல்லது வடிவத்தைக் குறிக்காது.",
      statusValidating: "ஏற்றுமதிக்கு முன் எழுத்தில்லா சரிபார்ப்பு நடைபெறுகிறது…",
      statusExportedSuffix: "எழுத்தில்லா சரிபார்ப்புக்குப் பின் பதிவிறக்கப்பட்டது.",
      statusPrinted: "எழுத்தில்லா சரிபார்ப்புக்குப் பின் ஸ்டிக்கர் தாள் அச்சிட அனுப்பப்பட்டது.",
      nothingToExport: "ஏற்றுமதி செய்ய எதுவுமில்லை.",
      nothingToPrint: "அச்சிட எதுவுமில்லை.",
    },
    staffWorkflow: {
      topbarTitle: "PictaDose — பணியாளர் மருந்துச்சீட்டு சரிபார்ப்பு",
      topbarSub: "எழுத்தில்லா நோயாளர் திட்டத்தை உருவாக்கும் முன் பிரித்தெடுக்கப்பட்ட விவரங்களைச் சரிபார்க்கவும்",
      signInRequiredTitle: "பணியாளர் உள்நுழைவு தேவை:",
      signInRequiredBody: "மருந்துச்சீட்டுகளைப் பதிவேற்றவும் மாத்திரை விவரங்களைச் சேமிக்கவும் மேல் வலதுபுறத்தில் மருந்தாளர் அல்லது பராமரிப்பாளராக உள்நுழையவும்.",
      signInSignUpBtn: "உள்நுழைவு / பதிவு",
      signedInAs: "உள்நுழைந்தவர்:",
      pharmacistPerms: "முழு அனுமதி: பதிவேற்றம், நோயாளர் எண், பிரித்தெடுத்தல், திருத்தம், சரிபார்ப்பு மற்றும் அங்கீகாரம்.",
      caregiverPerms: "பராமரிப்பாளர் அனுமதி: பதிவேற்றி வரைவாகச் சேமிக்கலாம். நோயாளர் பார்க்க மருந்தாளர் அங்கீகரிக்க வேண்டும்.",
      checkingBackend: "பின்தள API (/api/health) சரிபார்க்கிறது…",
      backendConnected: "பின்தள API இணைக்கப்பட்டது",
      backendRoutesTo: "கோரிக்கைகள் /api/prescriptions/* வழியாக செல்கின்றன.",
      backendOffline: "பின்தள API இணைப்பில்லை",
      localDemoActive: "உள்ளூர் டெமோ முறை செயல்பாட்டில் உள்ளது — பிரித்தெடுத்தலும் அங்கீகாரமும் உள்ளூரில் உருவகப்படுத்தப்படுகின்றன.",
      startBackendHint: "பின்தள சேவையகத்தைத் தொடங்கவும் அல்லது உள்ளூர் டெமோ முறையை இயக்கவும்.",
      retryBackend: "மீண்டும் முயற்சி",
      enableDemoMode: "உள்ளூர் டெமோ முறையை இயக்கு",
      disableDemoMode: "டெமோ முறையை நிறுத்து",
      stepUpload: "பதிவேற்றம்",
      stepExtract: "AI பிரித்தெடுத்தல்",
      stepReview: "பணியாளர் ஆய்வு",
      stepEdit: "மருந்து திருத்தம்",
      stepVerify: "திட்ட சரிபார்ப்பு",
      stepApprove: "அங்கீகாரம்",
      stepVisualPlan: "படத் திட்டம்",
      uploadCardTitle: "1. நோயாளர் தகவல் & மருந்துச்சீட்டு பதிவேற்றம்",
      patientPhoneLabel: "நோயாளர் தொலைபேசி எண்",
      patientPhonePlaceholder: "10–15 இலக்கங்கள் (எ.கா. 9876543210)",
      patientPhoneHint: "முகப்புத் திரையில் நோயாளர் பார்க்க மருந்துகளை இணைக்கிறது.",
      patientNameLabel: "நோயாளர் பெயர் (விருப்பம்)",
      patientNamePlaceholder: "எ.கா. மாதிரி நோயாளர்",
      dropzonePrompt: "மருந்துச்சீட்டு படம் அல்லது PDF ஐத் தேர்ந்தெடுக்கவும்",
      dropzoneFormats: "ஏற்கப்படும் கோப்புகள்: PNG, JPG, WEBP, PDF (அதிகபட்சம் 15 MB)",
      browseFiles: "கோப்பைத் தேர்ந்தெடு",
      runExtraction: "பிரித்தெடுத்தலை இயக்கு",
      extracting: "பிரித்தெடுக்கிறது…",
      samplePresetsTitle: "அல்லது மாதிரி மருந்துச்சீட்டை முயற்சிக்கவும்",
      reviewSectionTitle: "2. பிரித்தெடுக்கப்பட்ட மருந்துகளைச் சரிபார்த்து திருத்தவும்",
      addMedicine: "மருந்து சேர்",
      saveDraft: "வரைவைச் சேமி",
      verifyPlan: "சரிபார்க்கப்பட்டதாகக் குறி",
      approvePlan: "திட்டத்தை அங்கீகரி",
      openVisualPlanBtn: "எழுத்தில்லா படத் திட்டத்தைத் திற",
      savedPrescriptionsTitle: "சேமிக்கப்பட்ட மருந்துச்சீட்டுகள்",
      noSavedPrescriptions: "சேமிக்கப்பட்ட மருந்துச்சீட்டுகள் இன்னும் இல்லை.",
      refreshList: "புதுப்பி",
      loadPrescription: "திற",
    },
  },

  hi: {
    common: {
      appName: "PictaDose",
      english: "अंग्रेज़ी (English)",
      tamil: "तमिल (தமிழ்)",
      hindi: "हिन्दी",
      changeLanguage: "भाषा बदलें",
      chooseLanguage: "अपनी भाषा चुनें",
      languageHint: "प्रोटोटाइप के टेक्स्ट और वॉइस निर्देशों को अंग्रेज़ी, तमिल या हिन्दी में बदलने के लिए भाषा चुनें।",
      languageModalNote: "प्रोटोटाइप की सभी स्क्रीन पर टेक्स्ट और रोगी के लिए वॉइस निर्देश तुरंत बदल जाते हैं। दवाओं के नाम पर्चे के अनुसार ही रहते हैं।",
      close: "बंद करें",
      selected: "चुना गया",
      listen: "सुनें",
      listenAll: "सब सुनें",
      stop: "रोकें",
      play: "चलाएँ",
      pause: "रोकें (Pause)",
      resume: "फिर चलाएँ",
      replay: "दोबारा सुनें",
      preparingAudio: "आवाज़ तैयार हो रही है…",
      generatedAudioLabel: "जनरेट की गई आवाज़ (Gemini TTS)",
      deviceAudioLabel: "डिवाइस की आवाज़",
      audioProgressLabel: "ऑडियो प्रगति",
      closeAudio: "ऑडियो प्लेयर बंद करें",
      morning: "सुबह",
      midday: "दोपहर",
      evening: "शाम",
      bedtime: "रात सोने से पहले",
      timeUnstated: "समय उल्लेखित नहीं",
      beforeFood: "खाने से पहले",
      withFood: "खाने के साथ",
      afterFood: "खाने के बाद",
      anytimeFood: "कभी भी (भोजन वैकल्पिक)",
      checkFoodTiming: "भोजन समय जाँचें",
      noFoodRequirement: "भोजन की कोई शर्त नहीं",
      tabletSingular: "गोली",
      tabletPlural: "गोलियाँ",
      capsuleSingular: "कैप्सूल",
      capsulePlural: "कैप्सूल",
      daySingular: "दिन",
      dayPlural: "दिन",
      pharmacist: "फार्मासिस्ट",
      caregiver: "देखभालकर्ता",
    },
    nav: {
      brandSub: "रोगी दवा समय-सारणी एवं देखभालकर्ता / फार्मासिस्ट पोर्टल",
      patientMedicines: "रोगी की दवाइयाँ",
      staffPortal: "स्टाफ़ पोर्टल",
      logOut: "लॉग आउट",
      signUp: "साइन अप",
      staffLogin: "फार्मासिस्ट / देखभालकर्ता लॉगिन",
      visualPlanBarTitle: "चित्र-आधारित दवा योजना और पैकेट लेबल",
      independentUseCheck: "स्वतंत्र उपयोग जाँच",
      backToStaffPortal: "स्टाफ़ पोर्टल पर लौटें",
      syntheticDemoTitle: "सिंथेटिक डेमो स्वीकृत योजना सक्रिय:",
      syntheticDemoDesc: "2 सिंथेटिक दवाओं वाली स्वीकृत योजना के साथ स्वतंत्र उपयोग गाइड चल रहा है।",
    },
    patientHome: {
      heroTitle: "अपनी दवाइयाँ और दैनिक समय देखें",
      heroSub: "लॉगिन की आवश्यकता नहीं। अपने फार्मासिस्ट द्वारा स्वीकृत दवाइयाँ और समय देखने के लिए नीचे फ़ोन नंबर दर्ज करें।",
      phoneLabel: "रोगी का फ़ोन नंबर",
      phonePlaceholder: "फ़ोन नंबर दर्ज करें (जैसे 9876543210)",
      checking: "जाँच हो रही है…",
      viewMyMedicines: "मेरी दवाइयाँ देखें",
      localDemoPrefix: "लोकल डेमो मोड सक्रिय: सैंपल फ़ोन 9876543210 आज़माएँ",
      localDemoOr: "या फार्मासिस्ट के रूप में पर्चा अपलोड करके स्वीकृत करें।",
      phoneValidationError: "अपनी फ़ार्मेसी या देखभालकर्ता द्वारा पंजीकृत 10 से 15 अंकों का फ़ोन नंबर दर्ज करें।",
      loadError: "इस फ़ोन नंबर के लिए दवाइयाँ लोड नहीं हो सकीं।",
      languageCardTitle: "भाषा चुनें / Language / மொழி",
      languageCardHint: "प्रोटोटाइप का टेक्स्ट और दवा के वॉइस निर्देश अंग्रेज़ी, तमिल या हिन्दी में बदलें।",
      signedInAs: "लॉगिन:",
      pharmacistDesc: "आप रोगी के फ़ोन नंबर के साथ पर्चा अपलोड कर सकते हैं, सत्यापित कर सकते हैं और योजना स्वीकृत कर सकते हैं।",
      caregiverDesc: "आप रोगी के फ़ोन नंबर के साथ पर्चा अपलोड कर सकते हैं और फार्मासिस्ट समीक्षा के लिए दवा विवरण सहेज सकते हैं।",
      openStaffPortal: "स्टाफ़ पर्चा पोर्टल खोलें",
      staffQuestionTitle: "क्या आप फार्मासिस्ट या देखभालकर्ता हैं?",
      staffQuestionDesc: "रोगी के नंबर पर पर्चा और दवा समय-सारणी अपलोड करने के लिए नया खाता बनाएँ या लॉगिन करें।",
      signUpNewUser: "साइन अप (नया उपयोगकर्ता)",
      loginStaff: "लॉगिन (फार्मासिस्ट / देखभालकर्ता)",
      noPlansTitlePrefix: "फार्मासिस्ट द्वारा स्वीकृत कोई दवा नहीं मिली:",
      noPlansHint: "यदि आपके देखभालकर्ता या फ़ार्मेसी ने अभी पर्चा अपलोड किया है, तो फार्मासिस्ट से इसे सत्यापित और स्वीकृत करने के लिए कहें।",
      showingPrefix: "दिखाया जा रहा है:",
      approvedPlanSingular: "स्वीकृत पर्चा",
      approvedPlanPlural: "स्वीकृत पर्चे",
      showingFor: "फ़ोन:",
      approvedMedicinePlan: "स्वीकृत दवा योजना",
      approvedByPrefix: "स्वीकृतकर्ता:",
      pharmacistApproved: "फार्मासिस्ट द्वारा स्वीकृत",
      openVisualPlan: "बिना-टेक्स्ट विज़ुअल प्लान खोलें",
      durationLabel: "अवधि:",
      noteLabel: "नोट:",
      caregiverRoleTitle: "देखभालकर्ता की भूमिका",
      caregiverRoleDesc: "रोगी का फ़ोन नंबर दर्ज करता है, पर्चा अपलोड करता है और दवा विवरण ड्राफ़्ट के रूप में सहेजता है।",
      pharmacistRoleTitle: "फार्मासिस्ट की भूमिका",
      pharmacistRoleDesc: "पर्चों की समीक्षा, सत्यापन और स्वीकृति देता है ताकि रोगी सुरक्षित रूप से दवाइयाँ और समय देख सकें।",
      listenDisclaimer: "अपनी चुनी हुई भाषा (अंग्रेज़ी, तमिल या हिन्दी) में दवा निर्देश सुनने के लिए 'सुनें' पर टैप करें।",
    },
    auth: {
      loginTitle: "स्टाफ़ लॉगिन (फार्मासिस्ट / देखभालकर्ता)",
      signupTitle: "स्टाफ़ खाता बनाएँ",
      subtitle: "रोगियों को खाते की आवश्यकता नहीं है — वे होम स्क्रीन पर केवल अपना फ़ोन नंबर दर्ज करते हैं।",
      loginTab: "लॉगिन",
      signupTab: "साइन अप",
      fullNameLabel: "पूरा नाम",
      fullNamePlaceholder: "जैसे डॉ. अनन्या / कार्तिक",
      roleLabel: "भूमिका",
      caregiverRoleSub: "अपलोड करें और दवा विवरण भरें",
      pharmacistRoleSub: "सत्यापित करें और योजना स्वीकृत करें",
      phoneLabel: "फ़ोन नंबर",
      phonePlaceholder: "10–15 अंकों का फ़ोन नंबर",
      passwordLabel: "पासवर्ड",
      passwordPlaceholderSignup: "कम से कम 8 अक्षर",
      passwordPlaceholderLogin: "अपना पासवर्ड दर्ज करें",
      demoNote: "डेमो खाते: फार्मासिस्ट 9111111111 / pharmacist123 • देखभालकर्ता 9222222222 / caregiver123",
      localDemoAccounts: "लोकल डेमो मोड: डेमो खाते ऑफ़लाइन भी काम करते हैं।",
      submitSignup: "खाता बनाएँ",
      submitLogin: "लॉगिन करें",
      submitting: "कृपया प्रतीक्षा करें…",
      invalidPhone: "कृपया 10 से 15 अंकों का मान्य फ़ोन नंबर दर्ज करें।",
      invalidName: "कृपया अपना पूरा नाम दर्ज करें (कम से कम 2 अक्षर)।",
      invalidPassword: "पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।",
      enterPassword: "कृपया अपना पासवर्ड दर्ज करें।",
      authFailed: "प्रमाणीकरण विफल रहा। कृपया विवरण जाँचें।",
    },
    patientGuide: {
      guardBrandTitle: "PictaDose — रोगी स्वतंत्र उपयोग प्रदर्शन",
      guardBrandSub: "सदस्य 5 · समझ जाँच और वॉइस सहायता",
      backToStaffWorkflow: "स्टाफ़ कार्यप्रवाह पर लौटें",
      approvedRequiredTitle: "स्वीकृत पर्चा आवश्यक:",
      approvedRequiredBody: "रोगी की स्वतंत्र उपयोग जाँच केवल पूर्ण-इकाई खुराक और स्पष्ट समय वाले स्वीकृत पर्चे पर ही चल सकती है।",
      currentStatus: "वर्तमान स्थिति:",
      topbarTitle: "PictaDose — क्या आप इस योजना का पालन कर सकते हैं?",
      topbarSub: "स्वतंत्र उपयोग टीच-बैक और वैकल्पिक वॉइस सहायता (डेमो अवलोकन)",
      visualPlanHandoff: "विज़ुअल प्लान",
      staffWorkflowBtn: "स्टाफ़ कार्यप्रवाह",
      showStaffView: "स्टाफ़ दृश्य",
      patientTab: "रोगी दृश्य (बिना टेक्स्ट)",
      staffTab: "स्टाफ़ सारांश और सबमिट",
      hideStaffChrome: "स्टाफ़ नियंत्रण छिपाएँ (शुद्ध रोगी स्क्रीन)",
      facilitatorControls: "सहायक नियंत्रण:",
      targetPackage: "लक्ष्य पैकेट",
      rowPrefix: "पंक्ति",
      markUnable: "कार्य पूरा करने में असमर्थ चिह्नित करें",
      resetObservation: "रीसेट करें",
      assistancePlaceholder: "यदि स्टाफ़ ने प्रतीक समझाया तो वैकल्पिक नोट...",
      recordExplanation: "स्टाफ़ स्पष्टीकरण दर्ज करें",
      doNotCoachHint: "पहले प्रयास से पहले न समझाएँ। पहला टैप स्वतः लॉक हो जाता है।",
      voiceSupportAria: "वैकल्पिक अंग्रेज़ी, तमिल और हिन्दी वॉइस प्लेबैक",
      summaryDisclaimerTitle: "केवल उपयोगिता प्रदर्शन अवलोकन:",
      summaryDisclaimerBody: "यह प्रोटोटाइप टीच-बैक केवल प्रदर्शन सत्र में देखे गए परिणाम दर्ज करता है। इसे नैदानिक प्रमाण न मानें।",
      planIdVersion: "प्लान आईडी और संस्करण",
      demoSessionId: "डेमो सत्र आईडी",
      targetMedicine: "लक्ष्य दवा",
      completionTime: "पूर्ण होने का समय",
      sessionInProgress: "सत्र अभी जारी है",
      staffAssistance: "स्टाफ़ सहायता",
      noneRecorded: "कोई रिकॉर्ड नहीं",
      yesLoggedPrefix: "हाँ (",
      yesLoggedSuffix: " दर्ज)",
      optionalVoiceSupport: "वैकल्पिक वॉइस सहायता",
      voiceUsedPrefix: "प्रयुक्त",
      voiceNotUsed: "प्रयुक्त नहीं",
      colTask: "समझ कार्य",
      colResult: "प्रथम प्रयास परिणाम",
      colInputVsExpected: "चुना गया बनाम अपेक्षित",
      colTimestamp: "समय",
      taskMedicineMatch: "1. कौन सी दवा? (पैकेट-से-चार्ट मिलान)",
      taskQuantity: "2. कितनी मात्रा? (पूर्ण-इकाई चित्र)",
      taskTiming: "3. कब? (समय चित्र)",
      taskFoodRelation: "4. भोजन संबंध (स्पष्ट निर्देश होने पर)",
      notApplicableFood: "लागू नहीं (पर्चे में नहीं)",
      skippedFoodReason: "स्वतः छोड़ा गया (कोई स्पष्ट भोजन संकेत नहीं)",
      selectedLabel: "चुना:",
      expectedLabel: "अपेक्षित:",
      loggedExplanationsTitle: "दर्ज स्टाफ़ प्रतीक स्पष्टीकरण",
      backendPersistence: "बैकएंड संग्रहण:",
      submittingToBackend: "बैकएंड पर भेजा जा रहा है…",
      retrySubmit: "पुनः प्रयास करें",
      submitObservation: "अवलोकन बैकएंड पर सहेजें",
      savedByBackend: "बैकएंड द्वारा सहेजा गया:",
      notSavedToBackend: "बैकएंड में सहेजा नहीं गया:",
      inspectJsonSummary: "POST /api/comprehension/submit का JSON पेलोड देखें",
      statusCompleted: "पूर्ण",
      statusFirstTryCorrect: "पहला प्रयास: सही",
      statusFirstTryIncorrect: "पहला प्रयास: गलत",
      statusPending: "लंबित",
      statusUnable: "पूरा करने में असमर्थ",
    },
    visualPlan: {
      eyebrow: "PictaDose · VIT Unscripted · Track 02",
      title: "बिना-टेक्स्ट चित्र-आधारित दवा योजना",
      heroCopy: "नीचे दिए गए स्टाफ़ टूल में शब्द हो सकते हैं। सफ़ेद फ़्रेम के अंदर की कलाकृति और मुद्रित पैकेट स्टिकर में केवल चित्र, आकार, पैटर्न और रेखाएँ हैं — कोई शब्द, अंक, नाम या तारीख़ नहीं।",
      demoScenariosTitle: "डेमो परिदृश्य",
      demoScenariosDesc: "स्वीकृत योजना और अवरुद्ध इनपुट के बीच बदलें। अवरुद्ध इनपुट कभी भी रोगी कलाकृति नहीं बनाते।",
      generationGateTitle: "निर्माण द्वार (Generation Gate)",
      generationGateDesc: "योजना केवल ऐसे स्वीकृत, वर्तमान पर्चे से बनती है जिसका डेटा स्पष्ट रूप से दिखाया जा सके।",
      gateOkTitle: "स्वीकृत और वर्तमान — योजना तैयार।",
      gateOkBodyPrefix: "योजना",
      gateOkVersion: "संस्करण",
      gateOkBodySuffix: "इस संस्करण के पहचान चिह्न स्थिर हैं।",
      gateBlockedTitle: "योजना निर्माण अवरुद्ध।",
      staffSummaryTitle: "स्टाफ़ सारांश",
      staffSummaryDesc: "यहाँ टेक्स्ट की अनुमति है। दवाओं के नाम स्टाफ़ पक्ष और फ़ार्मेसी लेबल पर रहते हैं।",
      colMarker: "चिह्न",
      colMedicineId: "दवा ID",
      colDose: "खुराक",
      colSchedule: "समय",
      colDuration: "अवधि",
      chartPreviewTitle: "रोगी चार्ट पूर्वावलोकन",
      chartPreviewDesc: "सफ़ेद फ़्रेम के अंदर सब कुछ निर्यातित कलाकृति है। इसमें कोई शब्द, अक्षर, संख्या, नाम या तिथि नहीं है।",
      downloadChartSvg: "चार्ट SVG डाउनलोड करें",
      downloadChartPng: "चार्ट PNG डाउनलोड करें",
      downloadChartPdf: "चार्ट PDF डाउनलोड करें",
      stickersTitle: "मिलते-जुलते पैकेट स्टिकर",
      stickersDesc: "स्टिकर का आकार, रंग और पैटर्न चार्ट की पंक्ति के बिल्कुल समान है।",
      printStickers: "स्टिकर शीट प्रिंट करें",
      downloadStickersSvg: "स्टिकर SVG डाउनलोड करें",
      downloadStickersPng: "स्टिकर PNG डाउनलोड करें",
      downloadStickersPdf: "स्टिकर PDF डाउनलोड करें",
      physicalDemoTitle: "भौतिक मिलान डेमो",
      physicalDemoDesc: "दो सिंथेटिक पैकेटों पर अलग-अलग PictaDose स्टिकर लगे हैं। उन्हें चार्ट के समान प्रतीकों से मिलाएँ।",
      demoPackagePrefix: "डेमो पैकेट",
      markerLabel: "चिह्न",
      safetyNoteTitle: "सुरक्षा अंतर:",
      safetyNoteBody: "PictaDose चिह्न केवल मिलान सहायता हैं, दवा की पहचान नहीं। इन्हें कभी भी गोली या कैप्सूल के वास्तविक रंग या आकार से न जोड़ें।",
      statusValidating: "निर्यात से पहले बिना-टेक्स्ट स्रोत की जाँच हो रही है…",
      statusExportedSuffix: "शून्य-टेक्स्ट सत्यापन के बाद निर्यात किया गया।",
      statusPrinted: "शून्य-टेक्स्ट सत्यापन के बाद स्टिकर शीट प्रिंट के लिए भेजी गई।",
      nothingToExport: "निर्यात करने के लिए कुछ नहीं है।",
      nothingToPrint: "प्रिंट करने के लिए कुछ नहीं है।",
    },
    staffWorkflow: {
      topbarTitle: "PictaDose — स्टाफ़ पर्चा समीक्षा",
      topbarSub: "बिना-टेक्स्ट रोगी योजना बनाने से पहले निकाले गए निर्देशों की जाँच करें",
      signInRequiredTitle: "स्टाफ़ साइन-इन आवश्यक:",
      signInRequiredBody: "पर्चा अपलोड करने और दवा विवरण सहेजने के लिए ऊपर दाईं ओर से फार्मासिस्ट या देखभालकर्ता के रूप में लॉगिन या साइन अप करें।",
      signInSignUpBtn: "साइन इन / साइन अप",
      signedInAs: "लॉगिन:",
      pharmacistPerms: "पूर्ण अनुमतियाँ: अपलोड, रोगी फ़ोन दर्ज करना, एक्सट्रैक्ट, संपादन, सत्यापन और स्वीकृति।",
      caregiverPerms: "देखभालकर्ता अनुमतियाँ: पर्चा अपलोड करें, रोगी फ़ोन व दवा विवरण भरें और ड्राफ़्ट सहेजें। रोगी के देखने से पहले फार्मासिस्ट की स्वीकृति आवश्यक है।",
      checkingBackend: "बैकएंड API (/api/health) की जाँच हो रही है…",
      backendConnected: "बैकएंड API जुड़ा हुआ है",
      backendRoutesTo: "अनुरोध /api/prescriptions/* पर जाते हैं।",
      backendOffline: "बैकएंड API ऑफ़लाइन है",
      localDemoActive: "लोकल डेमो मोड सक्रिय है — एक्सट्रैक्शन और स्वीकृति स्थानीय रूप से सिमुलेट किए जाते हैं।",
      startBackendHint: "वर्कफ़्लो देखने के लिए बैकएंड सर्वर शुरू करें या लोकल डेमो मोड चालू करें।",
      retryBackend: "पुनः प्रयास",
      enableDemoMode: "लोकल डेमो मोड चालू करें",
      disableDemoMode: "डेमो मोड बंद करें",
      stepUpload: "पर्चा अपलोड",
      stepExtract: "AI एक्सट्रैक्शन",
      stepReview: "स्टाफ़ समीक्षा",
      stepEdit: "दवा संपादन",
      stepVerify: "योजना सत्यापन",
      stepApprove: "योजना स्वीकृति",
      stepVisualPlan: "विज़ुअल प्लान",
      uploadCardTitle: "1. रोगी जानकारी एवं पर्चा अपलोड",
      patientPhoneLabel: "रोगी का फ़ोन नंबर",
      patientPhonePlaceholder: "10–15 अंक (जैसे 9876543210)",
      patientPhoneHint: "स्वीकृत दवाओं को जोड़ता है ताकि रोगी उन्हें होम स्क्रीन पर देख सके।",
      patientNameLabel: "रोगी का नाम (वैकल्पिक)",
      patientNamePlaceholder: "जैसे डेमो रोगी",
      dropzonePrompt: "पर्चे की छवि या PDF चुनें या यहाँ छोड़ें",
      dropzoneFormats: "स्वीकृत फ़ॉर्मेट: PNG, JPG, WEBP, PDF (अधिकतम 15 MB)",
      browseFiles: "फ़ाइल चुनें",
      runExtraction: "एक्सट्रैक्शन चलाएँ",
      extracting: "एक्सट्रैक्ट हो रहा है…",
      samplePresetsTitle: "या एक सिंथेटिक सैंपल पर्चा आज़माएँ",
      reviewSectionTitle: "2. निकाली गई दवाओं की समीक्षा और संपादन",
      addMedicine: "दवा जोड़ें",
      saveDraft: "ड्राफ़्ट सहेजें",
      verifyPlan: "सत्यापित चिह्नित करें",
      approvePlan: "योजना स्वीकृत करें",
      openVisualPlanBtn: "बिना-टेक्स्ट विज़ुअल प्लान खोलें",
      savedPrescriptionsTitle: "सहेजे गए पर्चे",
      noSavedPrescriptions: "अभी कोई सहेजा गया पर्चा नहीं है।",
      refreshList: "रीफ़्रेश",
      loadPrescription: "खोलें",
    },
  },
};
