export interface MeasurementResponse {
  debug_info: {
    scale_factor: number;
    user_height_cm: number;
    frontUrl: string;
    sideUrl: string;
  };
  measurements: {
    shoulder_width: number;
    chest_width: number;
    chest_circumference: number;
    waist_width: number;
    waist: number;
    hip_width: number;
    hip: number;
    neck_width: number;
    neck: number;
    arm_length: number;
    shirt_length: number;
    thigh: number;
    thigh_circumference: number;
    trouser_length: number;
  };
}
