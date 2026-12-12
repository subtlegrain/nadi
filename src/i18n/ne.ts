// Nepali is the source of truth. Plain words, the way a family in Pokhara talks.
export const ne = {
  appName: 'नाडी',
  tagline: 'प्रेसर, सुगर र औषधिको डायरी',
  disclaimer: 'यो अभिलेख मात्र हो, उपचार सल्लाह होइन',
  navToday: 'आज',
  navVitals: 'नाप',
  navSend: 'पठाउने',
  navFamily: 'परिवार',
  emptyMeds: 'अहिलेसम्म औषधि छैन। परिवारले "परिवार" मा गएर औषधि थप्नुहोस्।',
  goFamily: 'औषधि थप्न जानुहोस्',
  memoryOnly: 'यो फोनले डाटा सुरक्षित राख्न दिएन। ब्याकअप फाइल बनाइराख्नुहोस्।',
} as const;

export type Key = keyof typeof ne;
