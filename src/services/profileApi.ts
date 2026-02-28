import { ProfileData, SectionId } from '../store/usePhysicianProfileStore';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  validationErrors?: Record<SectionId, Record<string, string>>;
}

/**
 * Validates the complete profile data before submission
 * Returns validation errors organized by section and field
 */
export const validateProfileData = (profileData: ProfileData): Record<SectionId, Record<string, string>> => {
  const errors: Record<SectionId, Record<string, string>> = {
    personalIdentifiers: {},
    professionalInformation: {},
    licensure: {},
    documentUploads: {},
    questionnaires: {},
    digitalSignature: {},
    optionalPreferences: {},
  };

  // Validate Personal Identifiers
  if (!profileData.personalIdentifiers) {
    errors.personalIdentifiers['_global'] = 'Personal identifiers section is required';
  } else {
    const pi = profileData.personalIdentifiers;
    if (!pi.legalFirstName?.trim()) errors.personalIdentifiers['legalFirstName'] = 'First name is required';
    if (!pi.legalLastName?.trim()) errors.personalIdentifiers['legalLastName'] = 'Last name is required';
    if (!pi.email?.trim()) errors.personalIdentifiers['email'] = 'Email is required';
    if (!pi.email?.includes('@')) errors.personalIdentifiers['email'] = 'Valid email is required';
    if (!pi.phone?.trim()) errors.personalIdentifiers['phone'] = 'Phone number is required';
    if (!pi.address?.trim()) errors.personalIdentifiers['address'] = 'Address is required';
    if (!pi.city?.trim()) errors.personalIdentifiers['city'] = 'City is required';
    if (!pi.state?.trim()) errors.personalIdentifiers['state'] = 'State is required';
    if (!pi.zipCode?.trim()) errors.personalIdentifiers['zipCode'] = 'ZIP code is required';
  }

  // Validate Professional Information
  if (!profileData.professionalInformation) {
    errors.professionalInformation['_global'] = 'Professional information section is required';
  } else {
    const prof = profileData.professionalInformation;
    if (!prof.npiNumber?.trim()) errors.professionalInformation['npiNumber'] = 'NPI number is required';
    if (!prof.specialty?.trim()) errors.professionalInformation['specialty'] = 'Specialty is required';
    if (!prof.yearsExperience) errors.professionalInformation['yearsExperience'] = 'Years of experience is required';
  }

  // Validate Licensure
  if (!profileData.licensure) {
    errors.licensure['_global'] = 'Licensure section is required';
  } else if (!profileData.licensure.licenses || profileData.licensure.licenses.length === 0) {
    errors.licensure['licenses'] = 'At least one license is required';
  }

  // Validate Document Uploads
  if (!profileData.documentUploads) {
    errors.documentUploads['_global'] = 'Document uploads section is required';
  } else {
    const docs = profileData.documentUploads;
    if (!docs.cv) {
      errors.documentUploads['cv'] = 'CV/Resume is required';
    }
    if (!docs.npdbReport) {
      errors.documentUploads['npdbReport'] = 'NPDB Report is required';
    }
  }

  // Validate Questionnaires
  if (!profileData.questionnaires) {
    console.log('Questionnaires data is missing:', profileData.questionnaires);
    errors.questionnaires['_global'] = 'Questionnaires section is required';
  } else if(!profileData.questionnaires.facilityQuestionnaire || !profileData.questionnaires.insuranceQuestionnaire) {
    console.log('One of the questionnaires is missing:', profileData.questionnaires);
    errors.questionnaires['_global'] = 'Both facility and insurance questionnaires are required';
  } else {
    console.log('Validating questionnaires:', profileData.questionnaires);
    const fq = profileData.questionnaires.facilityQuestionnaire;
    const iq = profileData.questionnaires.insuranceQuestionnaire;
    if(fq.length!=7){
        errors.questionnaires['facilityQuestionnaire'] = 'All facility questionnaire questions must be answered';
    }
    if(iq.length!=7){
        errors.questionnaires['insuranceQuestionnaire'] = 'All insurance questionnaire questions must be answered';
    }
  }

  // Validate Digital Attestation
  if (!profileData.digitalSignature) {
    errors.digitalSignature['_global'] = 'Digital attestation is required';
  } else {
    const sig = profileData.digitalSignature;
    if (!sig.signature?.trim()) errors.digitalSignature['signature'] = 'Signature is required';
    if (!sig.attestationAgreed) errors.digitalSignature['attestationAgreed'] = 'You must agree to the attestation';
  }

  return errors;
};

/**
 * Main submission handler for physician profile
 * Validates data, makes API call, and handles errors
 * Validation errors are returned organized by section for granular error handling
 */
export const submitPhysicianProfile = async (
  profileData: ProfileData
): Promise<ApiResponse> => {
  try {
    // Validate profile data first
    const validationErrors = validateProfileData(profileData);
    const hasErrors = Object.values(validationErrors).some((section) => Object.keys(section).length > 0);

    if (hasErrors) {
      return {
        success: false,
        error: 'Please fix validation errors',
        validationErrors,
      };
    }
    console.log('Submitting profile with data:', profileData);
    // Make API call with all profile data
    const response = await fetch('/api/physician/profile/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        personalIdentifiers: profileData.personalIdentifiers,
        professionalInformation: profileData.professionalInformation,
        licensure: profileData.licensure,
        documentUploads: profileData.documentUploads,
        questionnaires: profileData.questionnaires,
        digitalSignature: profileData.digitalSignature,
        optionalPreferences: profileData.optionalPreferences,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      
      // If backend returns validation errors, return them organized by section
      if (response.status === 400 && errorData.validationErrors) {
        return {
          success: false,
          error: errorData.message || 'Validation failed',
          validationErrors: errorData.validationErrors,
        };
      }

      throw new Error(errorData.message || `HTTP ${response.status}`);
    }

    const data = await response.json();

    return {
      success: true,
      data,
    };
  } catch (error) {
    console.error('Profile submission error:', error);

    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to submit profile. Please try again.',
    };
  }
};

/**
 * Partial update for a specific section (auto-save during form filling)
 * Less strict validation than full submission
 */
export const updateProfileSection = async (
  sectionId: SectionId,
  data: any
): Promise<ApiResponse> => {
  try {
    const response = await fetch('/api/physician/profile/section', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sectionId,
        data,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || `HTTP ${response.status}`);
    }

    const result = await response.json();

    return {
      success: true,
      data: result,
    };
  } catch (error) {
    console.error(`Error updating section ${sectionId}:`, error);

    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update section',
    };
  }
};
