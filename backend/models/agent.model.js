import mongoose from 'mongoose';

const journeyRecordSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    trim: true,
  },
  bookingDate: {
    type: String,
    required: true,
    match: /^\d{4}-\d{2}-\d{2}$/,
  },
  journeyDate: {
    type: String,
    match: /^\d{4}-\d{2}-\d{2}$/,
  },
  pnr: {
    type: String,
    required: true,
    trim: true,
    maxlength: 24,
  },
  from: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
  },
  to: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
  },
  passengerCount: {
    type: Number,
    required: true,
    min: 1,
    validate: Number.isInteger,
  },
  quota: {
    type: String,
    required: true,
    enum: ['Tatkal', 'Premium Tatkal', 'General (Opening)', 'Counter', 'VIP'],
  },
  farePrice: {
    type: Number,
    required: true,
    min: 0,
  },
  totalAmount: {
    type: Number,
    required: true,
    min: 0,
  },
  paymentReceived: {
    type: Number,
    required: true,
    min: 0,
  },
  remainingDues: {
    type: Number,
    required: true,
    min: 0,
  },
  profit: {
    type: Number,
    required: true,
    min: 0,
  },
  paymentMethod: {
    type: String,
    required: true,
    enum: ['Cash', 'UPI', 'Bank transfer', 'Card', 'Other'],
  },
  paymentStatus: {
    type: String,
    required: true,
    enum: ['paid', 'remaining'],
  },
}, {
  _id: false,
  strict: 'throw',
  versionKey: false,
});

journeyRecordSchema.pre('validate', function migrateLegacyJourneyDate() {
  if (this.bookingDate === undefined && this.journeyDate !== undefined) {
    this.bookingDate = this.journeyDate;
  }
  if (this.bookingDate !== undefined) {
    this.journeyDate = undefined;
  }
});

const agentSchema = new mongoose.Schema({
  ownerEmail: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    index: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 80,
  },
  phone: {
    type: String,
    required: true,
    trim: true,
    maxlength: 24,
    validate: {
      validator: (value) => {
        const digitCount = value.replace(/\D/g, '').length;
        return digitCount >= 7 && digitCount <= 15;
      },
      message: 'Phone number must contain 7 to 15 digits.',
    },
  },
  records: {
    type: [journeyRecordSchema],
    default: [],
  },
}, {
  collection: 'agents',
  strict: 'throw',
  versionKey: false,
});

export const Agent = mongoose.models.Agent ?? mongoose.model('Agent', agentSchema);
