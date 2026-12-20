export type Job = {
  id: number;
  title: string;
  description: string;
  requiredSkills: string | null;
  qualification: string | null;
  experience: string | null;
  location: string | null;
  employmentType: string | null;
  salaryRange: string | null;
  applicationDeadline: string | null;
  active: boolean;
  createdAt: string | null;
  companyName: string | null;
};

export type CandidateProject = {
  id: number;
  title: string;
  taggedAs: 'WORK' | 'EDUCATION';
  clientName: string;
  status: 'IN_PROGRESS' | 'FINISHED';
  startDate: string | null;
  endDate: string | null;
  description: string;
  liveDemoUrl: string | null;
  githubUrl: string | null;
  createdAt: string | null;
};

export type ApplicationStatus =
  | 'APPLIED'
  | 'UNDER_REVIEW'
  | 'SHORTLISTED'
  | 'REJECTED'
  | 'SELECTED';

export type ApplicationMethod = 'MANUAL' | 'WITH_RESUME';

export type EducationLevel =
  | 'TENTH'
  | 'INTERMEDIATE'
  | 'DIPLOMA'
  | 'DEGREE'
  | 'BTECH'
  | 'MCA'
  | 'MBA'
  | 'UNDERGRADUATE'
  | 'POSTGRADUATE'
  | 'DOCTORATE'
  | 'OTHER';

export type CandidateEducation = {
  level: EducationLevel;
  qualification: string | null;
  institution: string | null;
  graduationYear: number | null;
  course?: string | null;
  specialization?: string | null;
  courseType?: 'FULL_TIME' | 'PART_TIME' | 'DISTANCE' | null;
  startYear?: number | null;
  endYear?: number | null;
  gradingSystem?: 'PERCENTAGE' | 'CGPA' | 'GPA' | 'GRADES' | 'OTHER' | null;
};

export type Application = {
  id: number;
  jobId: number;
  jobTitle: string;
  candidateName: string;
  candidateEmail: string;
  candidateSkills: string | null;
  candidatePhone: string | null;
  candidateLocation: string | null;
  candidateEducation: string | null;
  candidateExperience: string | null;
  candidateProfessionalSummary: string | null;
  candidatePhotoAttached: boolean;
  status: ApplicationStatus;
  method: ApplicationMethod;
  coverLetter: string | null;
  resumeAttached: boolean;
  appliedAt: string | null;
  interviewScheduledAt: string | null;
  interviewTimeZone: string | null;
  interviewDetails: string | null;
};

export type CandidateProfile = {
  name: string;
  email: string;
  phone: string | null;
  location: string | null;
  education: string | null;
  graduationYear: number | null;
  experienceYears: number | null;
  skills: string | null;
  experience: string | null;
  professionalSummary: string | null;
  educationHistory: CandidateEducation[];
  resumePath: string | null;
  photoPath: string | null;
  resumeFileName: string | null;
  latitude: number | null;
  longitude: number | null;
};

export type RecruiterProfile = {
  name: string;
  email: string;
  phone: string | null;
  companyName: string;
  companyDescription: string | null;
  companyWebsite: string | null;
  companyLocation: string | null;
  photoPath: string | null;
};

export type CandidateStats = {
  jobsApplied: number;
  resumeAnalysisScore: number;
  averageInterviewScore: number;
  shortlistedApplications: number;
};

export type RecruiterStats = {
  totalJobs: number;
  totalApplications: number;
  shortlistedCandidates: number;
  rejectedCandidates: number;
};
