import { useState } from 'react';
import {
  EMPTY_PRODUCT,
  toFormValues,
  toProductPayload,
  validateProductForm,
} from '../utils/validateProduct';

/**
 * Add / edit form. It validates on submit, shows server-side field errors
 * (e.g. duplicate SKU), and calls onSubmit(payload) which must return a promise.
 */
export default function ProductForm({ product, categories = [], onSubmit, onCancel }) {
  const [values, setValues] = useState(product ? toFormValues(product) : EMPTY_PRODUCT);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const validationErrors = validateProductForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(toProductPayload(values));
    } catch (error) {
      setErrors(error.fieldErrors || {});
      setFormError(error.message);
      setSubmitting(false);
    }
  };

  const field = (name, label, props = {}) => (
    <div className={`field ${props.wide ? 'field-wide' : ''}`}>
      <label htmlFor={name}>
        {label}
        {props.required && <span className="required">*</span>}
      </label>
      <input
        id={name}
        name={name}
        value={values[name]}
        onChange={handleChange}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
        type={props.type || 'text'}
        min={props.min}
        step={props.step}
        list={props.list}
        placeholder={props.placeholder}
        autoFocus={props.autoFocus}
      />
      {errors[name] && (
        <span id={`${name}-error`} className="field-error">
          {errors[name]}
        </span>
      )}
    </div>
  );

  return (
    <form onSubmit={handleSubmit} noValidate>
      {formError && <div className="form-error" role="alert">{formError}</div>}
      <div className="form-grid">
        {field('name', 'Product name', { required: true, wide: true, autoFocus: true, placeholder: 'e.g. Wireless Keyboard' })}
        {field('sku', 'SKU', { required: true, placeholder: 'e.g. ELEC-KB-01' })}
        {field('category', 'Category', { required: true, list: 'category-options', placeholder: 'e.g. Electronics' })}
        {field('quantity', 'Quantity', { required: true, type: 'number', min: 0, step: 1 })}
        {field('minimumStock', 'Minimum stock', { required: true, type: 'number', min: 0, step: 1 })}
        {field('price', 'Unit price (₹)', { required: true, type: 'number', min: 0, step: '0.01' })}
        {field('supplier', 'Supplier', { placeholder: 'Optional' })}
        <div className="field field-wide">
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            name="description"
            rows={3}
            value={values.description}
            onChange={handleChange}
            aria-invalid={Boolean(errors.description)}
            placeholder="Optional"
          />
          {errors.description && <span className="field-error">{errors.description}</span>}
        </div>
      </div>
      <datalist id="category-options">
        {categories.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <p className="form-hint">
        A product is marked <strong>Low Stock</strong> when its quantity is at or below the minimum stock.
      </p>
      <div className="form-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : product ? 'Save changes' : 'Add product'}
        </button>
      </div>
    </form>
  );
}
