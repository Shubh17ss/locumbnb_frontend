import { useState, useEffect } from 'react';
import { useAuth } from '@clerk/clerk-react';

interface Address {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  zipCode: string;
}

interface PersonalIdentifiers {
  firstName: string;
  middleName?: string;
  lastName: string;
  email: string;
  dateOfBirth?: string;
  ssnLastFour?: string;
  phoneNumber: string;
  address: Address;
}

interface ProfessionalInformation {
  npiNumber: string;
  deaNumber?: string;
  specialty: string;
  subspecialty?: string;
  yearsExperience?: string | number;
  boardCertified?: boolean;
  boardCertificationDetails?: string;
}

export interface ProfileCompletionStatus {
  personalIdentifiers: boolean;
  professionalInformation: boolean;
  licensure: boolean;
  documentUploads: boolean;
  questionnaires: boolean;
  digitalSignature: boolean;
}

export interface PhysicianProfile {
  userId: string;
  personalIdentifiers: PersonalIdentifiers | null;
  professionalInformation: ProfessionalInformation | null;
  travelPreferences: any;
  licenses: any[];
  documents: any[];
  questionnaires: any[];
  digitalSignature: any;
  completionStatus: ProfileCompletionStatus;
  isComplete: boolean;
  lastUpdated: string;
}

export const useProfileCompletion = () => {
  const { userId, isLoaded, isSignedIn } = useAuth();
  const [profile, setProfile] = useState<PhysicianProfile | null>(null);
  const [completionPercentage, setCompletionPercentage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const calculateCompletion = (status: ProfileCompletionStatus): number => {
    const sections = Object.values(status);
    const completedSections = sections.filter(Boolean).length;
    return Math.round((completedSections / sections.length) * 100);
  };

  const checkProfileComplete = (status: ProfileCompletionStatus): boolean => {
    return Object.values(status).every(Boolean);
  };

  const fetchProfile = async () => {
    try {
      setLoading(true);

      if (!isLoaded) {
        setLoading(false);
        return;
      }

      if (!isSignedIn || !userId) {
        setError('No authenticated user');
        setIsAuthenticated(false);
        setLoading(false);
        return;
      }

      setIsAuthenticated(true);

      // Fetch profile from backend API
      const response = await fetch(`/api/physician/profile/${userId}`, {
        headers: {
          'Authorization': `Bearer ${userId}`,
        },
      });

      if (!response.ok) {
        if (response.status === 404) {
          // Profile doesn't exist, create initial empty profile
          const newProfile: PhysicianProfile = {
            userId: userId,
            personalIdentifiers: null,
            professionalInformation: null,
            travelPreferences: null,
            licenses: [],
            documents: [],
            questionnaires: [],
            digitalSignature: null,
            completionStatus: {
              personalIdentifiers: false,
              professionalInformation: false,
              licensure: false,
              documentUploads: false,
              questionnaires: false,
              digitalSignature: false,
            },
            isComplete: false,
            lastUpdated: new Date().toISOString(),
          };

          setProfile(newProfile);
          setCompletionPercentage(0);
          setLoading(false);
          return;
        }
        throw new Error('Failed to fetch profile');
      }

      const data = await response.json();

      const hasProfessionalInfo =
        !!data.npi_number ||
        !!data.dea_number ||
        !!data.specialty ||
        !!data.subspecialty ||
        (data.years_experience !== null && data.years_experience !== undefined && data.years_experience !== '') ||
        typeof data.board_certified === 'boolean' ||
        !!data.board_certification_details;

      const profileData: PhysicianProfile = {
        userId: data.user_id,
        personalIdentifiers: data.first_name
          ? {
              firstName: data.first_name,
              middleName: data.middle_name,
              lastName: data.last_name,
              email: data.email,
              dateOfBirth: data.date_of_birth,
              ssnLastFour: data.ssn_last_four,
              phoneNumber: data.phone_number,
              address: {
                line1: data.address_line1,
                line2: data.address_line2,
                city: data.city,
                state: data.state,
                zipCode: data.zip_code,
              },
            }
          : null,

        professionalInformation: hasProfessionalInfo
          ? {
              npiNumber: data.npi_number ? String(data.npi_number) : '',
              deaNumber: data.dea_number || '',
              specialty: data.specialty || '',
              subspecialty: data.subspecialty || '',
              yearsExperience: data.years_experience ?? '',
              boardCertified: typeof data.board_certified === 'boolean' ? data.board_certified : null,
              boardCertificationDetails: data.board_certification_details || '',
            }
          : null,

        travelPreferences: data.travel_preferences || null,
        licenses: data.licenses || [],
        documents: data.documents || [],
        questionnaires: data.questionnaires || [],
        digitalSignature: data.digital_signature
          ? {
              signature: data.digital_signature,
              timestamp: data.signature_timestamp,
              ipAddress: data.signature_ip,
              attestationAgreed: data.attestation_agreed,
            }
          : null,

        completionStatus: (() => {
          const rawStatus = data.completion_status || {};
          return {
            personalIdentifiers: rawStatus.personalIdentifiers || false,
            professionalInformation: rawStatus.professionalInformation || false,
            licensure: rawStatus.licensure || false,
            documentUploads: rawStatus.documentUploads || false,
            questionnaires: rawStatus.standardQuestionnaires || rawStatus.questionnaires || false,
            digitalSignature: rawStatus.digitalAttestation || rawStatus.digitalSignature || false,
          };
        })(),

        isComplete: data.is_complete || false,
        lastUpdated: data.updated_at,
      };

      setProfile(profileData);
      setCompletionPercentage(data.completion_percentage || 0);
      setLoading(false);
    } catch (err) {
      console.error('Error in fetchProfile:', err);
      setError('Failed to load profile');
      setLoading(false);
    }
  };

  const updateCompletionStatus = async (
    section: keyof ProfileCompletionStatus,
    isComplete: boolean
  ) => {
    if (!isAuthenticated || !userId) {
      console.warn('Cannot update completion status: User not authenticated');
      return;
    }

    try {
      const currentStatus = profile?.completionStatus || {
        personalIdentifiers: false,
        professionalInformation: false,
        licensure: false,
        documentUploads: false,
        questionnaires: false,
        digitalSignature: false,
      };

      const newStatus = { ...currentStatus, [section]: isComplete };
      const isProfileComplete = checkProfileComplete(newStatus);
      const percentage = calculateCompletion(newStatus);

      const response = await fetch(`/api/physician/profile/${userId}/completion`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${userId}`,
        },
        body: JSON.stringify({
          completionStatus: newStatus,
          isComplete: isProfileComplete,
          completionPercentage: percentage,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update completion status');
      }

      setProfile((prev: PhysicianProfile | null) =>
        prev
          ? {
              ...prev,
              completionStatus: newStatus,
              isComplete: isProfileComplete,
              lastUpdated: new Date().toISOString(),
            }
          : null
      );
      setCompletionPercentage(percentage);
    } catch (err) {
      console.error('Error in updateCompletionStatus:', err);
    }
  };

  const updateProfile = async (updates: Partial<PhysicianProfile>) => {
    if (!isAuthenticated || !userId) {
      console.warn('Cannot update profile: User not authenticated');
      return;
    }

    try {
      const response = await fetch(`/api/physician/profile/${userId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${userId}`,
        },
        body: JSON.stringify(updates),
      });

      if (!response.ok) {
        throw new Error('Failed to update profile');
      }

      setProfile((prev: PhysicianProfile | null) =>
        prev
          ? {
              ...prev,
              ...updates,
              lastUpdated: new Date().toISOString(),
            }
          : null
      );
    } catch (err) {
      console.error('Error in updateProfile:', err);
    }
  };

  useEffect(() => {
    if (isLoaded) {
      fetchProfile();
    }
  }, [isLoaded, userId]);

  return {
    profile,
    completionPercentage,
    updateCompletionStatus,
    updateProfile,
    isProfileComplete: profile?.isComplete || false,
    loading,
    error,
    refetch: fetchProfile,
    isAuthenticated,
  };
};