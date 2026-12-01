import { type InferSchemaType, type Model, model, models, Schema } from "mongoose";

const noteSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    body: { type: String, default: "", trim: true },
  },
  { timestamps: true },
);

export type NoteDoc = InferSchemaType<typeof noteSchema>;

/**
 * Sample model showing the hot-reload-safe registration pattern.
 * Replace or delete it when you add your real models.
 */
export const Note: Model<NoteDoc> =
  (models.Note as Model<NoteDoc> | undefined) ?? model<NoteDoc>("Note", noteSchema);
