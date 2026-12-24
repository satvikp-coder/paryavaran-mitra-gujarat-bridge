import type { EmergencyContact } from '../types/app';

export const EMERGENCY_CONTACTS: ReadonlyArray<EmergencyContact> = [
  {
    id: 'police-112',
    number: '112',
    href: 'tel:112',
    labelKey: 'emergencyPolice',
    sublabelKey: 'emergencyPoliceSub',
    urgent: true,
  },
  {
    id: 'forest-1926',
    number: '1926',
    href: 'tel:1926',
    labelKey: 'emergencyForest',
    sublabelKey: 'emergencyForestSub',
    urgent: false,
  },
  {
    id: 'pm-helpdesk',
    number: '+91 97148 39280',
    href: 'tel:+919714839280',
    labelKey: 'emergencyHelpdesk',
    sublabelKey: 'emergencyHelpdeskSub',
    urgent: false,
  },
];

export const ORG_CONTACT = {
  email: 'paryavaranmitra@yahoo.com',
  emailHref: 'mailto:paryavaranmitra@yahoo.com',
  phone: '+91 97148 39280',
  phoneHref: 'tel:+919714839280',
  website: 'https://paryavaranmitra.org.in',
};
