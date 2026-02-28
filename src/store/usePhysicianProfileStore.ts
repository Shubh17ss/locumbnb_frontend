import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

// Section data types - flexible structure to accommodate component-specific types
// Components will have their own interfaces and cast as needed
export type SectionData = Record<string, any>;

export type SectionId = 
  | 'personalIdentifiers'
  | 'professionalInformation'
  | 'licensure'
  | 'documentUploads'
  | 'questionnaires'
  | 'digitalSignature'
  | 'optionalPreferences';

export interface ProfileData {
  personalIdentifiers: SectionData | null;
  professionalInformation: SectionData | null;
  licensure: SectionData | null;
  documentUploads: SectionData | null;
  questionnaires: SectionData | null;
  digitalSignature: SectionData | null;
  optionalPreferences: SectionData | null;
}

interface PhysicianProfileState {
  // Data
  profileData: ProfileData;
  sectionErrors: Record<SectionId, Record<string, string>>;
  
  // Loading & Status
  isLoading: boolean;
  isSaving: boolean;
  activeSection: number;
  
  // Actions
  updateSection: (sectionId: SectionId, data: SectionData) => void;
  setSectionErrors: (sectionId: SectionId, errors: Record<string, string>) => void;
  clearSectionErrors: (sectionId: SectionId) => void;
  setActiveSection: (index: number) => void;
  setIsLoading: (loading: boolean) => void;
  setIsSaving: (saving: boolean) => void;
  resetProfile: () => void;
  getProfileForSubmission: () => ProfileData;
}

const INITIAL_PROFILE_DATA: ProfileData = {
  personalIdentifiers: null,
  professionalInformation: null,
  licensure: null,
  documentUploads: null,
  questionnaires: null,
  digitalSignature: null,
  optionalPreferences: null,
};

const INITIAL_ERRORS: Record<SectionId, Record<string, string>> = {
  personalIdentifiers: {},
  professionalInformation: {},
  licensure: {},
  documentUploads: {},
  questionnaires: {},
  digitalSignature: {},
  optionalPreferences: {},
};

export const usePhysicianProfileStore = create<PhysicianProfileState>()(
  devtools(
    (set, get) => ({
      profileData: INITIAL_PROFILE_DATA,
      sectionErrors: INITIAL_ERRORS,
      isLoading: false,
      isSaving: false,
      activeSection: 0,

      updateSection: (sectionId, data) => {
        set((state) => ({
          profileData: {
            ...state.profileData,
            [sectionId]: data,
          },
          // Clear errors when section is updated
          sectionErrors: {
            ...state.sectionErrors,
            [sectionId]: {},
          },
        }));
      },

      setSectionErrors: (sectionId, errors) => {
        set((state) => ({
          sectionErrors: {
            ...state.sectionErrors,
            [sectionId]: errors,
          },
        }));
      },

      clearSectionErrors: (sectionId) => {
        set((state) => ({
          sectionErrors: {
            ...state.sectionErrors,
            [sectionId]: {},
          },
        }));
      },

      setActiveSection: (index) => {
        set({ activeSection: index });
      },

      setIsLoading: (loading) => {
        set({ isLoading: loading });
      },

      setIsSaving: (saving) => {
        set({ isSaving: saving });
      },

      resetProfile: () => {
        set({
          profileData: INITIAL_PROFILE_DATA,
          sectionErrors: INITIAL_ERRORS,
          activeSection: 0,
          isLoading: false,
          isSaving: false,
        });
      },

      getProfileForSubmission: () => {
        return get().profileData;
      },
    }),
    { name: 'PhysicianProfileStore' }
  )
);
