import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ScanDocument = Scan & Document;

/**
 * Scan quality metrics from the Python scanner pipeline
 */
@Schema({ _id: false })
export class ScanQuality {
  @Prop({ required: true })
  grade: 'good' | 'borderline' | 'bad';

  @Prop({ type: [String], default: [] })
  notes: string[];

  @Prop()
  numFrames: number;

  @Prop()
  numWithBbox: number;

  @Prop()
  fracWithBbox: number;

  @Prop()
  meanMaskCoverage: number;

  @Prop()
  stdMaskCoverage: number;

  @Prop()
  meanBboxAreaFrac: number;

  @Prop()
  minBboxAreaFrac: number;

  @Prop()
  maxBboxAreaFrac: number;

  @Prop()
  numMasksTouchingEdges: number;

  @Prop()
  fracMasksTouchingEdges: number;
}

/**
 * Scale estimation results from ArUco marker detection
 */
@Schema({ _id: false })
export class ScaleEstimation {
  @Prop()
  userHeightMm: number;

  @Prop()
  markerHeightMmMean: number;

  @Prop()
  markerHeightMmStd: number;

  @Prop()
  mmPerPixelFloorMean: number;

  @Prop()
  usedFrames: number;
}

/**
 * View selection results (which frames were chosen for 3D reconstruction)
 */
@Schema({ _id: false })
export class ViewSelection {
  @Prop({ type: [Number], default: [] })
  selectedIndices: number[];

  @Prop()
  numSelected: number;
}

/**
 * Processing results from the scanner pipeline
 */
@Schema({ _id: false })
export class ProcessingResults {
  @Prop()
  status: 'success' | 'warn_quality' | 'error';

  @Prop()
  segBackend: string;

  @Prop()
  numFrames: number;

  @Prop()
  segmentedFrames: number;

  @Prop()
  framesWithBbox: number;

  @Prop({ type: ScanQuality })
  scanQuality: ScanQuality;

  @Prop({ type: ScaleEstimation })
  scaleEstimation: ScaleEstimation;

  @Prop({ type: ViewSelection })
  viewSelection: ViewSelection;

  @Prop()
  notes: string;
}

/**
 * Body measurements extracted from the 3D model
 */
@Schema({ _id: false })
export class BodyMeasurements {
  @Prop()
  height: number;

  @Prop()
  chest: number;

  @Prop()
  waist: number;

  @Prop()
  hips: number;

  @Prop()
  shoulders: number;

  @Prop()
  sleeveLength: number;

  @Prop()
  inseam: number;

  @Prop()
  neck: number;

  @Prop()
  armLength: number;
}

@Schema({ timestamps: true })
export class Scan {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({
    required: true,
    enum: ['pending_upload', 'uploading', 'uploaded', 'processing', 'completed', 'failed'],
    default: 'pending_upload',
    index: true,
  })
  status: string;

  @Prop({ required: true })
  userHeightCm: number;

  @Prop({ default: 'aruco' })
  scaleType: string;

  @Prop({ default: 150 })
  expectedImageCount: number;

  @Prop({ default: 0 })
  uploadedImageCount: number;

  @Prop({ type: [String], default: [] })
  imageKeys: string[]; // S3 keys for uploaded images

  @Prop()
  meshKey: string; // S3 key for the generated mesh

  @Prop()
  bodyMeshKey: string; // S3 key for canonical body mesh artifact

  @Prop()
  resultsKey: string; // S3 key for the results JSON

  @Prop()
  fittedSuitKey: string; // S3 key for fitted suit artifact

  @Prop({ type: ProcessingResults })
  processingResults: ProcessingResults;

  @Prop({ type: BodyMeasurements })
  measurements: BodyMeasurements;

  @Prop()
  errorMessage: string;

  @Prop({ type: Object })
  fitMeta: Record<string, any>;

  @Prop()
  processingStartedAt: Date;

  @Prop()
  processingCompletedAt: Date;

  // Timestamps added by { timestamps: true }
  createdAt: Date;
  updatedAt: Date;
}

export const ScanSchema = SchemaFactory.createForClass(Scan);

// Indexes for common queries
ScanSchema.index({ userId: 1, status: 1 });
ScanSchema.index({ userId: 1, createdAt: -1 });
