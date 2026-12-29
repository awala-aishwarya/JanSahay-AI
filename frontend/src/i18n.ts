import { Language, RecoveryPathway } from "./types";

interface Copy {
  brandTagline: string;
  unofficialBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  privacySummary: string;
  step1Label: string;
  schemeLabel: string;
  schemePlaceholder: string;
  inputTabUpload: string;
  inputTabText: string;
  dropzoneTitle: string;
  dropzoneSub: string;
  browseButton: string;
  removeFile: string;
  manualPlaceholder: string;
  samplesHeading: string;
  syntheticTag: string;
  useSample: string;
  analyzeButton: string;
  analyzingButton: string;
  aiMissingBanner: string;
  errorTitle: string;
  retryButton: string;
  emptyTitle: string;
  emptyBody: string;
  pathwayLabels: Record<RecoveryPathway, string>;
  confidenceLabel: string;
  detectedSchemeLabel: string;
  injectionWarning: string;
  unreadableWarning: string;
  explanationHeading: string;
  factsHeading: string;
  evidenceLabel: string;
  missingDocsHeading: string;
  stepsHeading: string;
  actorLabel: string;
  basisLabels: Record<"verified_rule" | "extracted" | "general_suggestion", string>;
  checklistHeading: string;
  checklistProgress: string;
  sourcesHeading: string;
  verifiedOn: string;
  uncertaintiesHeading: string;
  grievanceHeading: string;
  grievanceHint: string;
  subjectLabel: string;
  bodyLabel: string;
  copyDraft: string;
  copied: string;
  downloadReport: string;
  printReport: string;
  newAnalysis: string;
  fileTooLarge: string;
  unsupportedFile: string;
  footerNotice: string;
}

export const COPY: Record<Language, Copy> = {
  en: {
    brandTagline: "Government Application Recovery Assistant",
    unofficialBadge: "Unofficial Informational Service",
    heroTitle: "Understand your scholarship rejection and take the right next step.",
    heroSubtitle:
      "Upload a Telangana ePASS or NSP rejection notice (or paste the status message) to receive a plain-language explanation, missing document list, and verified recovery plan in English, Telugu, or Hindi.",
    privacySummary:
      "Privacy: Notices are processed in memory and are not permanently stored. Use synthetic samples when testing.",
    step1Label: "1. Select scholarship scheme",
    schemeLabel: "Scholarship Scheme",
    schemePlaceholder: "Choose scheme...",
    inputTabUpload: "Upload Document",
    inputTabText: "Paste Rejection Text",
    dropzoneTitle: "Drop your PDF, JPG, JPEG, or PNG notice here",
    dropzoneSub: "Maximum file size: 10 MB. Password-protected PDFs are not supported.",
    browseButton: "Choose File",
    removeFile: "Remove file",
    manualPlaceholder:
      "Paste the exact status message or officer remarks from ePASS, NSP, or PFMS...",
    samplesHeading: "Try a synthetic demo notice",
    syntheticTag: "Synthetic",
    useSample: "Load sample",
    analyzeButton: "Analyze Rejection Notice",
    analyzingButton: "Analyzing notice...",
    aiMissingBanner:
      "AI model configuration is not yet set on the backend. Set GEMINI_MODEL and your authorized credentials in .env to run live analysis.",
    errorTitle: "Could not complete analysis",
    retryButton: "Try Again",
    emptyTitle: "Your recovery plan will appear here",
    emptyBody:
      "Upload a notice or load a synthetic sample on the left. JanSahay AI separates facts extracted from the notice, verified official rules, and uncertain details.",
    pathwayLabels: {
      defective_self_rectification: "Defective / Shortfall — Online Self-Rectification Window",
      payment_pfms_npci: "Payment Failed / PFMS Rejected — Banking & NPCI Remediation",
      formally_rejected_escalation: "Formally Rejected (Edit Locked) — Offline / Grievance Escalation",
      eligibility_or_uncertain: "Uncertain or Eligibility Restriction — Confirmation Needed",
    },
    confidenceLabel: "Confidence",
    detectedSchemeLabel: "Detected scheme",
    injectionWarning:
      "Security notice: The submitted text contained embedded instructions that were ignored. Never share OTPs, bank PINs, or passwords.",
    unreadableWarning:
      "The document could not be read reliably. Upload a clearer scan/photo or paste the exact rejection remarks manually.",
    explanationHeading: "Plain-language explanation",
    factsHeading: "Facts extracted from your notice",
    evidenceLabel: "Evidence quote",
    missingDocsHeading: "Missing or required documents",
    stepsHeading: "Step-by-step recovery plan",
    actorLabel: "Action by",
    basisLabels: {
      verified_rule: "Verified official rule",
      extracted: "Extracted from notice",
      general_suggestion: "General suggestion",
    },
    checklistHeading: "Interactive recovery checklist",
    checklistProgress: "completed",
    sourcesHeading: "Verified official government sources",
    verifiedOn: "Verified",
    uncertaintiesHeading: "Uncertainties requiring confirmation",
    grievanceHeading: "Editable grievance / petition letter draft",
    grievanceHint:
      "Review and edit all bracketed placeholders before submitting through the official portal or office. JanSahay AI never submits petitions automatically.",
    subjectLabel: "Subject",
    bodyLabel: "Letter body",
    copyDraft: "Copy draft",
    copied: "Copied",
    downloadReport: "Download Report (.md)",
    printReport: "Print / Save PDF",
    newAnalysis: "Analyze Another Notice",
    fileTooLarge: "File exceeds the 10 MB limit. Please upload a smaller file.",
    unsupportedFile: "Only PDF, JPG, JPEG, and PNG files are accepted.",
    footerNotice:
      "JanSahay AI is an unofficial informational assistant, not a government website. It does not guarantee scholarship approval or submit applications.",
  },
  te: {
    brandTagline: "ప్రభుత్వ దరఖాస్తు పునరుద్ధరణ సహాయకం",
    unofficialBadge: "అనధికారిక సమాచార సేవ",
    heroTitle: "మీ స్కాలర్‌షిప్ తిరస్కరణ కారణాన్ని సులభంగా అర్థం చేసుకుని తదుపరి చర్య తీసుకోండి.",
    heroSubtitle:
      "తెలంగాణ ePASS లేదా NSP తిరస్కరణ నోటీసును అప్‌లోడ్ చేయండి (లేదా సందేశాన్ని పేస్ట్ చేయండి). తెలుగు, ఇంగ్లీష్ లేదా హిందీలో స్పష్టమైన వివరణ మరియు ధృవీకరించిన పునరుద్ధరణ ప్రణాళిక పొందండి.",
    privacySummary:
      "గోప్యత: అప్‌లోడ్ చేసిన నోటీసులు మెమరీలో మాత్రమే విశ్లేషించబడతాయి మరియు శాశ్వతంగా నిల్వ చేయబడవు.",
    step1Label: "1. స్కాలర్‌షిప్ పథకాన్ని ఎంచుకోండి",
    schemeLabel: "స్కాలర్‌షిప్ పథకం",
    schemePlaceholder: "పథకాన్ని ఎంచుకోండి...",
    inputTabUpload: "పత్రాన్ని అప్‌లోడ్ చేయండి",
    inputTabText: "తిరస్కరణ పాఠ్యాన్ని పేస్ట్ చేయండి",
    dropzoneTitle: "మీ PDF, JPG, JPEG లేదా PNG నోటీసును ఇక్కడ ఉంచండి",
    dropzoneSub: "గరిష్ట ఫైల్ పరిమాణం: 10 MB. పాస్‌వర్డ్ ఉన్న PDFలు పనిచేయవు.",
    browseButton: "ఫైల్ ఎంచుకోండి",
    removeFile: "ఫైల్ తొలగించండి",
    manualPlaceholder: "ePASS, NSP లేదా PFMS స్థితి సందేశాన్ని ఇక్కడ పేస్ట్ చేయండి...",
    samplesHeading: "నమూనా (సింథటిక్) నోటీసును ప్రయత్నించండి",
    syntheticTag: "నమూనా",
    useSample: "నమూనాను లోడ్ చేయండి",
    analyzeButton: "నోటీసును విశ్లేషించండి",
    analyzingButton: "విశ్లేషిస్తోంది...",
    aiMissingBanner:
      "బ్యాకెండ్‌లో AI మోడల్ కాన్ఫిగరేషన్ సెట్ చేయబడలేదు. నిజమైన విశ్లేషణ కోసం .env లో GEMINI_MODEL మరియు అధికారిక క్రెడెన్షియల్స్ సెట్ చేయండి.",
    errorTitle: "విశ్లేషణ పూర్తి కాలేదు",
    retryButton: "మళ్లీ ప్రయత్నించండి",
    emptyTitle: "మీ పునరుద్ధరణ ప్రణాళిక ఇక్కడ కనిపిస్తుంది",
    emptyBody:
      "ఎడమ వైపున నోటీసును అప్‌లోడ్ చేయండి లేదా నమూనాను లోడ్ చేయండి. నోటీసులోని వాస్తవాలు, ధృవీకరించిన నియమాలు మరియు అనిశ్చితులు విడిగా చూపబడతాయి.",
    pathwayLabels: {
      defective_self_rectification: "లోపం / షార్ట్‌ఫాల్ — ఆన్‌లైన్ సవరణ అవకాశం",
      payment_pfms_npci: "చెల్లింపు విఫలం / PFMS తిరస్కరణ — బ్యాంకింగ్ & NPCI పరిష్కారం",
      formally_rejected_escalation: "అధికారికంగా తిరస్కరణ (ఎడిట్ లాక్) — ఆఫ్‌లైన్ / ఫిర్యాదు చర్య",
      eligibility_or_uncertain: "అనిశ్చితం లేదా అర్హత పరిమితి — నిర్ధారణ అవసరం",
    },
    confidenceLabel: "నమ్మక స్థాయి",
    detectedSchemeLabel: "గుర్తించిన పథకం",
    injectionWarning:
      "భద్రతా హెచ్చరిక: పంపిన పాఠ్యంలో అనుచిత ఆదేశాలు గుర్తించబడి విస్మరించబడ్డాయి. OTP, బ్యాంక్ PIN లేదా పాస్‌వర్డ్ ఎవరితోనూ పంచుకోకండి.",
    unreadableWarning:
      "పత్రం స్పష్టంగా చదవలేకపోయాము. దయచేసి స్పష్టమైన ఫోటో అప్‌లోడ్ చేయండి లేదా పాఠ్యాన్ని మాన్యువల్‌గా నమోదు చేయండి.",
    explanationHeading: "సులభమైన వివరణ",
    factsHeading: "మీ నోటీసు నుండి సేకరించిన వాస్తవాలు",
    evidenceLabel: "ఆధార వాక్యం",
    missingDocsHeading: "తప్పిపోయిన లేదా అవసరమైన పత్రాలు",
    stepsHeading: "దశలవారీ పునరుద్ధరణ ప్రణాళిక",
    actorLabel: "చర్య తీసుకోవాల్సినవారు",
    basisLabels: {
      verified_rule: "ధృవీకరించిన ప్రభుత్వ నియమం",
      extracted: "నోటీసు నుండి సేకరించినది",
      general_suggestion: "సాధారణ సూచన",
    },
    checklistHeading: "పునరుద్ధరణ చెక్‌లిస్ట్",
    checklistProgress: "పూర్తయింది",
    sourcesHeading: "ధృవీకరించిన అధికారిక ప్రభుత్వ పోర్టల్‌లు",
    verifiedOn: "ధృవీకరించిన తేదీ",
    uncertaintiesHeading: "నిర్ధారణ అవసరమైన అంశాలు",
    grievanceHeading: "సవరించగల ఫిర్యాదు / వినతి పత్రం ముసాయిదా",
    grievanceHint:
      "అధికారిక పోర్టల్ లేదా కార్యాలయంలో సమర్పించే ముందు అన్ని వివరాలను సరిచూసుకోండి. ఈ యాప్ స్వయంగా దరఖాస్తులను పంపదు.",
    subjectLabel: "విషయం",
    bodyLabel: "పత్రం పాఠ్యం",
    copyDraft: "ముసాయిదాను కాపీ చేయండి",
    copied: "కాపీ చేయబడింది",
    downloadReport: "నివేదిక డౌన్‌లోడ్ (.md)",
    printReport: "ప్రింట్ / PDF సేవ్",
    newAnalysis: "మరో నోటీసును విశ్లేషించండి",
    fileTooLarge: "ఫైల్ 10 MB పరిమితిని మించింది. దయచేసి చిన్న ఫైల్ అప్‌లోడ్ చేయండి.",
    unsupportedFile: "PDF, JPG, JPEG మరియు PNG ఫైల్స్ మాత్రమే అనుమతించబడతాయి.",
    footerNotice:
      "JanSahay AI అనేది అనధికారిక సమాచార సహాయకం, ప్రభుత్వ వెబ్‌సైట్ కాదు. ఇది స్కాలర్‌షిప్ ఆమోదానికి హామీ ఇవ్వదు.",
  },
  hi: {
    brandTagline: "सरकारी आवेदन सुधार सहायक",
    unofficialBadge: "अनौपचारिक सूचना सेवा",
    heroTitle: "अपनी छात्रवृत्ति अस्वीकृति का कारण समझें और सही अगला कदम उठाएँ।",
    heroSubtitle:
      "तेलंगाना ePASS या NSP अस्वीकृति नोटिस अपलोड करें (या संदेश पेस्ट करें) और अंग्रेज़ी, तेलुगु या हिन्दी में सरल व्याख्या तथा सत्यापित सुधार योजना प्राप्त करें।",
    privacySummary:
      "गोपनीयता: अपलोड किए गए नोटिस केवल मेमोरी में प्रोसेस होते हैं और स्थायी रूप से सेव नहीं किए जाते।",
    step1Label: "1. छात्रवृत्ति योजना चुनें",
    schemeLabel: "छात्रवृत्ति योजना",
    schemePlaceholder: "योजना चुनें...",
    inputTabUpload: "दस्तावेज़ अपलोड करें",
    inputTabText: "अस्वीकृति संदेश पेस्ट करें",
    dropzoneTitle: "अपना PDF, JPG, JPEG या PNG नोटिस यहाँ छोड़ें",
    dropzoneSub: "अधिकतम फ़ाइल आकार: 10 MB। पासवर्ड से सुरक्षित PDF समर्थित नहीं हैं।",
    browseButton: "फ़ाइल चुनें",
    removeFile: "फ़ाइल हटाएँ",
    manualPlaceholder: "ePASS, NSP या PFMS की स्थिति या अधिकारी की टिप्पणी पेस्ट करें...",
    samplesHeading: "एक नकली (सिंथेटिक) डेमो नोटिस आज़माएँ",
    syntheticTag: "सिंथेटिक",
    useSample: "नमूना लोड करें",
    analyzeButton: "नोटिस का विश्लेषण करें",
    analyzingButton: "विश्लेषण जारी है...",
    aiMissingBanner:
      "बैकएंड पर AI मॉडल कॉन्फ़िगरेशन अभी सेट नहीं है। वास्तविक विश्लेषण के लिए .env में GEMINI_MODEL और अधिकृत क्रेडेंशियल सेट करें।",
    errorTitle: "विश्लेषण पूरा नहीं हो सका",
    retryButton: "पुनः प्रयास करें",
    emptyTitle: "आपकी सुधार योजना यहाँ दिखाई देगी",
    emptyBody:
      "बाईं ओर नोटिस अपलोड करें या नमूना लोड करें। यह ऐप नोटिस के तथ्यों, सत्यापित सरकारी नियमों और अनिश्चितताओं को अलग-अलग दिखाता है।",
    pathwayLabels: {
      defective_self_rectification: "त्रुटि / कमी — ऑनलाइन सुधार का अवसर",
      payment_pfms_npci: "भुगतान विफल / PFMS अस्वीकृत — बैंकिंग व NPCI सुधार",
      formally_rejected_escalation: "औपचारिक रूप से अस्वीकृत (एडिट लॉक) — ऑफ़लाइन / शिकायत अपील",
      eligibility_or_uncertain: "अनिश्चित या पात्रता सीमा — पुष्टि आवश्यक",
    },
    confidenceLabel: "विश्वसनीयता",
    detectedSchemeLabel: "पहचानी गई योजना",
    injectionWarning:
      "सुरक्षा सूचना: जमा किए गए टेक्स्ट में संदिग्ध निर्देश थे जिन्हें अनदेखा कर दिया गया। OTP, बैंक PIN या पासवर्ड साझा न करें।",
    unreadableWarning:
      "दस्तावेज़ स्पष्ट रूप से पढ़ा नहीं जा सका। कृपया साफ़ फ़ोटो अपलोड करें या टिप्पणी मैन्युअल रूप से पेस्ट करें।",
    explanationHeading: "सरल व्याख्या",
    factsHeading: "नोटिस से निकाले गए तथ्य",
    evidenceLabel: "प्रमाण उद्धरण",
    missingDocsHeading: "गुम या आवश्यक दस्तावेज़",
    stepsHeading: "चरण-दर-चरण सुधार योजना",
    actorLabel: "कार्रवाई करने वाला",
    basisLabels: {
      verified_rule: "सत्यापित सरकारी नियम",
      extracted: "नोटिस से प्राप्त",
      general_suggestion: "सामान्य सुझाव",
    },
    checklistHeading: "इंटरैक्टिव सुधार चेकलिस्ट",
    checklistProgress: "पूर्ण",
    sourcesHeading: "सत्यापित आधिकारिक सरकारी स्रोत",
    verifiedOn: "सत्यापन तिथि",
    uncertaintiesHeading: "पुष्टि की आवश्यकता वाली बातें",
    grievanceHeading: "संपादन योग्य शिकायत / अपील पत्र ड्राफ्ट",
    grievanceHint:
      "आधिकारिक पोर्टल या कार्यालय में जमा करने से पहले सभी कोष्ठक विवरण भरें और जांचें। JanSahay AI स्वतः शिकायत जमा नहीं करता।",
    subjectLabel: "विषय",
    bodyLabel: "पत्र का मुख्य भाग",
    copyDraft: "ड्राफ्ट कॉपी करें",
    copied: "कॉपी किया गया",
    downloadReport: "रिपोर्ट डाउनलोड (.md)",
    printReport: "प्रिंट / PDF सेव",
    newAnalysis: "नया नोटिस जांचें",
    fileTooLarge: "फ़ाइल 10 MB की सीमा से बड़ी है। कृपया छोटी फ़ाइल अपलोड करें।",
    unsupportedFile: "केवल PDF, JPG, JPEG और PNG फ़ाइलें स्वीकार की जाती हैं।",
    footerNotice:
      "JanSahay AI एक अनौपचारिक सूचना सहायक है, सरकारी वेबसाइट नहीं। यह छात्रवृत्ति स्वीकृति की गारंटी नहीं देता।",
  },
};
