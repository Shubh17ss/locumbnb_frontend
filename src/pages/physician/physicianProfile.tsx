import { useCallback, useMemo } from 'react';
import Navbar from '../../components/Navbar/navbar';
import PersonalIdentifiersSection from './components/PersonalIdentifiersSection';
import ProfessionalInformationSection from './components/ProfessionalInformationSection';
import { LicensureSection } from './components/LicensureSection';
import { DocumentUploadsSection } from './components/DocumentUploadsSection';
import { StandardQuestionnairesSection } from './components/StandardQuestionnairesSection';
import { DigitalAttestationSection } from './components/DigitalAttestationSection';
import { OptionalPreferencesSection } from './components/OptionalPreferencesSection';
import { usePhysicianProfileStore, SectionId, SectionData } from '../../store/usePhysicianProfileStore';
import { submitPhysicianProfile } from '../../services/profileApi';

const PhysicianProfile = () => {
  // Zustand store subscriptions
  const profileData = usePhysicianProfileStore((state) => state.profileData);
  const sectionErrors = usePhysicianProfileStore((state) => state.sectionErrors);
  const activeSection = usePhysicianProfileStore((state) => state.activeSection);
  const isSaving = usePhysicianProfileStore((state) => state.isSaving);

  // Store actions
  const updateSection = usePhysicianProfileStore((state) => state.updateSection);
  const setSectionErrors = usePhysicianProfileStore((state) => state.setSectionErrors);
  const setActiveSection = usePhysicianProfileStore((state) => state.setActiveSection);
  const setIsSaving = usePhysicianProfileStore((state) => state.setIsSaving);

  const sections = useMemo(
    () =>
      [
        { id: 'personalIdentifiers', name: 'Personal Identifiers', icon: 'ri-user-line', required: true },
        { id: 'professionalInformation', name: 'Professional Information', icon: 'ri-stethoscope-line', required: true },
        { id: 'licensure', name: 'Licensure', icon: 'ri-shield-check-line', required: true },
        { id: 'documentUploads', name: 'Document Uploads', icon: 'ri-file-upload-line', required: true },
        { id: 'questionnaires', name: 'Standard Questionnaires', icon: 'ri-questionnaire-line', required: true },
        { id: 'digitalSignature', name: 'Digital Attestation & Signature', icon: 'ri-quill-pen-line', required: true },
        // { id: 'optionalPreferences', name: 'Travel & Accommodation Preferences', icon: 'ri-flight-takeoff-line', required: false },
      ] as { id: SectionId; name: string; icon: string; required: boolean }[],
    []
  );
  const currentSection = sections[activeSection];
  const isLastSection = activeSection === sections.length - 1;

  // Section-specific validators for completion check - validates ONLY the data
 const isSectionComplete = useCallback((sectionId: SectionId): boolean => {
    const data = profileData[sectionId];

    // If no data exists, section is not complete
    if (!data) return false;

    // Helper to check if a string field has value
    const hasValue = (field: any): boolean => {
      return typeof field === 'string' && field.trim().length > 0;
    };

    // Validate required fields per section (ignore errors, only check data presence)
    switch (sectionId) {
      case 'personalIdentifiers':
        return (
          hasValue(data.legalFirstName) &&
          hasValue(data.legalLastName) &&
          hasValue(data.email) &&
          hasValue(data.phone) &&
          hasValue(data.address) &&
          hasValue(data.city) &&
          hasValue(data.state) &&
          hasValue(data.zipCode)
        );
      case 'professionalInformation':
        return (
          hasValue(data.npiNumber) &&
          hasValue(data.specialty) &&
          (typeof data.yearsExperience === 'number' || hasValue(data.yearsExperience))
        );
      case 'licensure':
        // At least one license must have all required fields filled
        if (!data.licenses || !Array.isArray(data.licenses) || data.licenses.length === 0) {
          return false;
        }
        return data.licenses.some((license: any) =>
          hasValue(license.state) &&
          hasValue(license.licenseNumber) &&
          hasValue(license.expirationDate) &&
          hasValue(license.status)
        );
      case 'documentUploads':
        // CV and NPDB Report are required
        return !!(data.cv && data.npdbReport);
      case 'questionnaires':
        // Both facility and insurance questionnaires must have answers
        return !!(
          data.facilityQuestionnaire && 
          Array.isArray(data.facilityQuestionnaire) && 
          data.facilityQuestionnaire.length > 0 &&
          data.insuranceQuestionnaire &&
          Array.isArray(data.insuranceQuestionnaire) &&
          data.insuranceQuestionnaire.length > 0
        );
      case 'digitalSignature':
        return !!(hasValue(data.signature || '') && data.attestationAgreed === true);
      case 'optionalPreferences':
        // Optional section, always complete
        return true;
      default:
        return false;
    }
  }, [profileData]);

  // Check which sections are complete (all required fields have data)
  const getSectionCompletion = useCallback((sectionId: SectionId): boolean => {
    return isSectionComplete(sectionId);
  }, [isSectionComplete]);

  // Determine if profile can be submitted (all required sections complete)
  const canSubmit = useMemo(() => {
    return sections
      .filter((s) => s.required)
      .every((s) => getSectionCompletion(s.id));
  }, [sections, getSectionCompletion]);

  // Navigation handlers
  const handlePrevious = useCallback(() => {
    if (activeSection > 0) setActiveSection(activeSection - 1);
  }, [activeSection, setActiveSection]);

  const handleNext = useCallback(() => {
    if (activeSection < sections.length - 1) setActiveSection(activeSection + 1);
  }, [activeSection, sections.length, setActiveSection]);

  // Main submission handler - validates all data and calls API
  const handleSubmitProfile = useCallback(async () => {
    setIsSaving(true);

    try {
      const result = await submitPhysicianProfile(profileData);

      if (!result.success) {
        // Set validation errors from backend response
        if (result.validationErrors) {
          Object.entries(result.validationErrors).forEach(([sectionId, errors]) => {
            if (Object.keys(errors).length > 0) {
              setSectionErrors(sectionId as SectionId, errors);
            }
          });

          // Show first section with errors
          const firstErrorSectionIndex = sections.findIndex(
            (s) => Object.keys(result.validationErrors![s.id] || {}).length > 0
          );
          if (firstErrorSectionIndex !== -1) {
            setActiveSection(firstErrorSectionIndex);
          }
        }

        alert(result.error || 'Failed to submit profile');
        return;
      }
      // Success - redirect to next step
      alert('Profile submitted successfully!');
      // TODO: Redirect to next page or dashboard
    } catch (error) {
      console.error('Submission error:', error);
      alert('An unexpected error occurred. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }, [profileData, sections, setIsSaving, setSectionErrors, setActiveSection]);

  // Save and exit handler
  const handleSaveAndExit = useCallback(async () => {
    // Auto-save current section before exiting
    setIsSaving(true);
    try {
      // TODO: Could add auto-save API call here if needed
      // For now, Zustand store persists to localStorage via devtools
      alert('Changes saved');
    } finally {
      setIsSaving(false);
    }
  }, [setIsSaving]);

  // Generic section update handler (called by all section components)
  const handleSectionDataChange = useCallback(
    (sectionId: SectionId, data: SectionData) => {
      updateSection(sectionId, data);
    },
    [updateSection]
  );

    return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <div className="bg-white border-b border-gray-200 mt-20">
        <div className="max-w-5xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Complete your professional profile</h1>
              <p className="text-sm text-gray-600 mt-1">
                This information is required before you can apply to assignments.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg border border-gray-200 p-4 sticky top-6">
              <h2 className="text-sm font-semibold text-gray-900 mb-4">Sections</h2>

              <nav className="space-y-1">
                {sections.map((section, index) => {
                  const completed = getSectionCompletion(section.id);

                  return (
                    <button
                      key={section.id}
                      onClick={() => setActiveSection(index)}
                      className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors cursor-pointer ${
                        index === activeSection ? 'bg-teal-50 border border-teal-200' : 'hover:bg-gray-50'
                      }`}
                    >
                      {/* Green Checkmark for completed sections */}
                      <div
                        className={`w-6 h-6 flex items-center justify-center rounded-full flex-shrink-0 ${
                          completed ? 'bg-green-500' : 'bg-gray-200'
                        }`}
                      >
                        {completed && <i className="ri-check-line text-white text-lg"></i>}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-sm font-medium truncate ${
                              index === activeSection ? 'text-teal-700' : 'text-gray-900'
                            }`}
                          >
                            {section.name}
                          </span>
                          {!section.required && <span className="text-xs text-blue-600 flex-shrink-0">Optional</span>}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Section Content */}
          <div className="lg:col-span-3">
            {currentSection.id === 'personalIdentifiers' && (
              <PersonalIdentifiersSection
                data={profileData.personalIdentifiers as any}
                errors={sectionErrors.personalIdentifiers}
                onUpdate={(data) => handleSectionDataChange('personalIdentifiers', data)}
              />
            )}

            {currentSection.id === 'professionalInformation' && (
              <ProfessionalInformationSection
                data={profileData.professionalInformation as any}
                errors={sectionErrors.professionalInformation}
                onUpdate={(data) => handleSectionDataChange('professionalInformation', data)}
              />
            )}

            {currentSection.id === 'licensure' && (
              <LicensureSection
                data={profileData.licensure as any}
                errors={sectionErrors.licensure}
                onUpdate={(data) => handleSectionDataChange('licensure', data)}
              />
            )}

            {currentSection.id === 'documentUploads' && (
              <DocumentUploadsSection
                data={profileData.documentUploads as any}
                errors={sectionErrors.documentUploads}
                onUpdate={(data) => handleSectionDataChange('documentUploads', data)}
              />
            )}

            {currentSection.id === 'questionnaires' && (
              <StandardQuestionnairesSection
                data={profileData.questionnaires as any}
                errors={sectionErrors.questionnaires}
                onUpdate={(data) => handleSectionDataChange('questionnaires', data)}
              />
            )}

            {currentSection.id === 'digitalSignature' && (
              <DigitalAttestationSection
                data={profileData.digitalSignature as any}
                errors={sectionErrors.digitalSignature}
                onUpdate={(data) => handleSectionDataChange('digitalSignature', data)}
              />
            )}

            {currentSection.id === 'optionalPreferences' && (
              <OptionalPreferencesSection
                data={profileData.optionalPreferences as any}
                errors={sectionErrors.optionalPreferences}
                onUpdate={(data) => handleSectionDataChange('optionalPreferences', data)}
              />
            )}

            {/* Navigation Buttons */}
            <div className="flex items-center justify-between mt-6">
              <button
                onClick={handlePrevious}
                disabled={activeSection === 0}
                className={`px-6 py-3 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  activeSection === 0
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                <i className="ri-arrow-left-line mr-2"></i>
                Previous
              </button>

              {!isLastSection ? (
                <button
                  onClick={handleNext}
                  className="px-6 py-3 bg-teal-600 text-white text-sm font-medium rounded-lg hover:bg-teal-700 transition-colors whitespace-nowrap cursor-pointer"
                >
                  Next
                  <i className="ri-arrow-right-line ml-2"></i>
                </button>
              ) : (
                <button
                  onClick={handleSubmitProfile}
                  disabled={!canSubmit || isSaving}
                  className={`px-6 py-3 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    !canSubmit || isSaving
                      ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                      : 'bg-teal-600 text-white hover:bg-teal-700'
                  }`}
                >
                  {isSaving ? 'Submitting...' : 'Submit Profile'}
                  <i className="ri-check-line ml-2"></i>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PhysicianProfile;
