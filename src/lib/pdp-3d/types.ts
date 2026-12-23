export type LightingMode = 'day' | 'night';

export type CameraPresetId =
  | 'aerial'
  | 'front'
  | 'side'
  | 'top'
  | 'ground'
  | 'free';

export type ConfidenceLevel = 'photo-verified' | 'hybrid' | 'estimated';

export interface Vector3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  labelEn: string;
  position: Vector3Tuple;
  target: Vector3Tuple;
  fov?: number;
}

export interface LandmarkInfo {
  id: string;
  name: string;
  shortName: string;
  category: 'heritage' | 'academic' | 'entrance' | 'courtyard' | 'context' | 'auxiliary';
  description: string;
  architecturalNotes: string[];
  yearOrEra: string;
  confidence: ConfidenceLevel;
  confidenceLabel: string;
  anchor: Vector3Tuple;
  cameraPosition: Vector3Tuple;
  cameraTarget: Vector3Tuple;
}

export interface ReferencePhotoEntry {
  id: number;
  title: string;
  subject: string;
  detailsExtracted: string;
  confidence: ConfidenceLevel;
}

export interface SceneVisibilityOptions {
  trees: boolean;
  details: boolean;
  context: boolean;
  labels: boolean;
}

export interface ProjectedLabel {
  id: string;
  name: string;
  x: number;
  y: number;
  visible: boolean;
  category: LandmarkInfo['category'];
}
