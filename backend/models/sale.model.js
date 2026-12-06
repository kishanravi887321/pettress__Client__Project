import mongoose from 'mongoose';

const saleSchema = new mongoose.Schema({
  ownerEmail: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    index: true,
  },
  category: {
    type: String,
    required: true,
    enum: ['software', 'vps', 'ip'],
  },
  customerName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
  },
  customerPhone: {
    type: String,
    required: true,
    trim: true,
    maxlength: 24,
    validate: {
      validator: (value) => {
        const digitCount = value.replace(/\D/g, '').length;
        return digitCount >= 7 && digitCount <= 15;
      },
      message: 'Customer phone number must contain 7 to 15 digits.',
    },
  },
  actualAmount: {
    type: Number,
    required: true,
    min: 0.01,
  },
  totalAmount: {
    type: Number,
    min: 0.01,
  },
  costAmount: {
    type: Number,
    min: 0,
  },
  profit: {
    type: Number,
  },
  paidAmount: {
    type: Number,
    required: true,
    min: 0,
  },
  date: {
    type: String,
    required: true,
    match: /^\d{4}-\d{2}-\d{2}$/,
  },
  name: {
    type: String,
    trim: true,
    maxlength: 140,
    required() {
      return this.category === 'software';
    },
  },
  dues: {
    type: Number,
    min: 0,
    required() {
      return this.category === 'software';
    },
  },
  series: {
    type: String,
    trim: true,
    maxlength: 140,
    required() {
      return this.category === 'vps' || this.category === 'ip';
    },
  },
  status: {
    type: String,
    enum: ['paid', 'remaining'],
    required() {
      return this.category === 'vps' || this.category === 'ip';
    },
  },
}, {
  collection: 'sales',
  strict: 'throw',
  versionKey: false,
});

saleSchema.pre('validate', function useLegacyAmountField() {
  if (this.actualAmount === undefined && this.totalAmount !== undefined) {
    this.actualAmount = this.totalAmount;
  }
});

saleSchema.pre('validate', function rejectFieldsFromOtherCategories() {
  if (this.category === 'software' && (this.series !== undefined || this.status !== undefined)) {
    this.invalidate('series', 'Software sales cannot have series or status fields.');
  }

  if (
    (this.category === 'vps' || this.category === 'ip')
    && (this.name !== undefined || this.dues !== undefined)
  ) {
    this.invalidate('name', 'Infrastructure sales cannot have name or dues fields.');
  }
});

export const Sale = mongoose.models.Sale ?? mongoose.model('Sale', saleSchema);
