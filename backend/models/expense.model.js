import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema({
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
  totalAmount: {
    type: Number,
    required: true,
    min: 0.01,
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
  collection: 'expenses',
  strict: 'throw',
  versionKey: false,
});

expenseSchema.pre('validate', function rejectFieldsFromOtherCategories() {
  if (this.category === 'software' && (this.series !== undefined || this.status !== undefined)) {
    this.invalidate('series', 'Software expenses cannot have series or status fields.');
  }

  if (
    (this.category === 'vps' || this.category === 'ip')
    && (this.name !== undefined || this.dues !== undefined)
  ) {
    this.invalidate('name', 'Infrastructure expenses cannot have name or dues fields.');
  }
});

export const Expense = mongoose.models.Expense
  ?? mongoose.model('Expense', expenseSchema);
