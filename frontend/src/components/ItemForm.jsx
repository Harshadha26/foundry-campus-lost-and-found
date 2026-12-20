import { useEffect, useRef, useState } from 'react';
import {
  Upload,
  X,
  Loader2,
  Gift,
  Info,
  Image as ImageIcon,
} from 'lucide-react';
import {
  CATEGORIES,
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_SIZE_BYTES,
  CURRENCY_SYMBOL,
} from '../utils/constants';
import { getTodayIsoDate } from '../utils/format';
import { resolveImageUrl } from '../services/api';

export default function ItemForm({
  mode = 'create',
  initialValues = null,
  submitting = false,
  serverError = '',
  serverFieldErrors = {},
  onSubmit,
  onCancel,
}) {
  const isEdit = mode === 'edit';
  const fileInputRef = useRef(null);

  const [itemName, setItemName] = useState(initialValues?.item_name || '');
  const [category, setCategory] = useState(initialValues?.category || '');
  const [description, setDescription] = useState(initialValues?.description || '');
  const [lostLocation, setLostLocation] = useState(initialValues?.lost_location || '');
  const [dateLost, setDateLost] = useState(
    initialValues?.date_lost ? String(initialValues.date_lost).slice(0, 10) : getTodayIsoDate()
  );

  const initialHasReward =
    initialValues?.reward_amount !== null &&
    initialValues?.reward_amount !== undefined &&
    Number(initialValues.reward_amount) > 0;

  const [offerReward, setOfferReward] = useState(initialHasReward);
  const [rewardAmount, setRewardAmount] = useState(
    initialHasReward ? String(initialValues.reward_amount) : ''
  );

  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(
    initialValues?.image_url ? resolveImageUrl(initialValues.image_url) : ''
  );
  const [clientErrors, setClientErrors] = useState({});

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const errors = { ...serverFieldErrors, ...clientErrors };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type.toLowerCase())) {
      setClientErrors((prev) => ({
        ...prev,
        image: 'Please choose a JPG, JPEG, PNG, or WEBP image file.',
      }));
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setClientErrors((prev) => ({
        ...prev,
        image: 'Image file size must be 5 MB or smaller.',
      }));
      return;
    }

    setClientErrors((prev) => {
      const next = { ...prev };
      delete next.image;
      return next;
    });

    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const clearSelectedFile = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setImageFile(null);
    setPreviewUrl(isEdit && initialValues?.image_url ? resolveImageUrl(initialValues.image_url) : '');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const validate = () => {
    const errs = {};

    if (!isEdit && !imageFile) {
      errs.image = 'Please upload a photograph of your lost item.';
    }
    if (itemName.trim().length < 2) {
      errs.itemName = 'Item name must be at least 2 characters.';
    }
    if (!CATEGORIES.includes(category)) {
      errs.category = 'Please select a category.';
    }
    if (description.trim().length < 10) {
      errs.description = 'Please enter a helpful description (at least 10 characters).';
    }
    if (lostLocation.trim().length < 2) {
      errs.lostLocation = 'Please enter where the item was lost.';
    }
    if (!dateLost) {
      errs.dateLost = 'Please select the date the item was lost.';
    } else if (dateLost > getTodayIsoDate()) {
      errs.dateLost = 'Date lost cannot be in the future.';
    }

    if (offerReward) {
      const num = Number(rewardAmount);
      if (!rewardAmount || !Number.isFinite(num) || num <= 0) {
        errs.rewardAmount = 'Enter a reward amount greater than 0, or select "No Reward".';
      } else if (num > 1000000) {
        errs.rewardAmount = 'Reward amount cannot exceed 1,000,000.';
      }
    }

    setClientErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const formData = new FormData();
    formData.append('itemName', itemName.trim());
    formData.append('category', category);
    formData.append('description', description.trim());
    formData.append('lostLocation', lostLocation.trim());
    formData.append('dateLost', dateLost);
    formData.append('rewardAmount', offerReward ? String(Number(rewardAmount)) : '');
    if (imageFile) {
      formData.append('image', imageFile);
    }

    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {serverError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {serverError}
        </div>
      )}

      {/* Image Upload */}
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-slate-800">
          Item Photograph {!isEdit && <span className="text-rose-500">*</span>}
        </label>
        <p className="mb-2.5 text-xs text-slate-500">
          Upload a clear photo (JPG, JPEG, PNG, or WEBP, max 5 MB) to help finders identify it.
        </p>

        {previewUrl ? (
          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
            <img
              src={previewUrl}
              alt="Item preview"
              className="max-h-80 w-full object-contain"
            />
            <div className="flex items-center justify-between border-t border-slate-200 bg-white px-4 py-2.5">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                <ImageIcon className="h-4 w-4 text-brand-600" />
                <span className="truncate max-w-[220px]">
                  {imageFile ? imageFile.name : 'Current uploaded image'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                >
                  Change Photo
                </button>
                {imageFile && (
                  <button
                    type="button"
                    onClick={clearSelectedFile}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                    aria-label="Remove selected image"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
              errors.image
                ? 'border-rose-300 bg-rose-50/40 hover:bg-rose-50'
                : 'border-slate-300 bg-slate-50/60 hover:border-brand-400 hover:bg-brand-50/40'
            }`}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-100 text-brand-600">
              <Upload className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-800">
              Click to upload an item photograph
            </p>
            <p className="mt-1 text-xs text-slate-500">JPG, JPEG, PNG or WEBP up to 5 MB</p>
          </button>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Upload item photograph"
        />
        {errors.image && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.image}</p>}
      </div>

      {/* Item Name & Category */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="itemName" className="mb-1.5 block text-sm font-semibold text-slate-800">
            Item Name <span className="text-rose-500">*</span>
          </label>
          <input
            id="itemName"
            type="text"
            value={itemName}
            onChange={(e) => {
              setItemName(e.target.value);
              if (clientErrors.itemName) setClientErrors((p) => ({ ...p, itemName: undefined }));
            }}
            placeholder="e.g., Navy Blue Sony Headphones"
            className={`input-field ${errors.itemName ? 'input-error' : ''}`}
          />
          {errors.itemName && (
            <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.itemName}</p>
          )}
        </div>

        <div>
          <label htmlFor="category" className="mb-1.5 block text-sm font-semibold text-slate-800">
            Category <span className="text-rose-500">*</span>
          </label>
          <select
            id="category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              if (clientErrors.category) setClientErrors((p) => ({ ...p, category: undefined }));
            }}
            className={`input-field ${errors.category ? 'input-error' : ''}`}
          >
            <option value="">Select a category</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          {errors.category && (
            <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.category}</p>
          )}
        </div>
      </div>

      {/* Description */}
      <div>
        <label htmlFor="description" className="mb-1.5 block text-sm font-semibold text-slate-800">
          Item Description <span className="text-rose-500">*</span>
        </label>
        <textarea
          id="description"
          rows={4}
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            if (clientErrors.description) setClientErrors((p) => ({ ...p, description: undefined }));
          }}
          placeholder="Include color, brand, distinguishing marks, stickers, or anything that helps a finder confirm it's yours."
          className={`input-field resize-y ${errors.description ? 'input-error' : ''}`}
        />
        <div className="mt-1 flex items-center justify-between">
          {errors.description ? (
            <p className="text-xs font-medium text-rose-600">{errors.description}</p>
          ) : (
            <p className="text-xs text-slate-400">Minimum 10 characters</p>
          )}
          <span className="text-xs text-slate-400">{description.length}/2000</span>
        </div>
      </div>

      {/* Location & Date */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="lostLocation"
            className="mb-1.5 block text-sm font-semibold text-slate-800"
          >
            Lost Location <span className="text-rose-500">*</span>
          </label>
          <input
            id="lostLocation"
            type="text"
            value={lostLocation}
            onChange={(e) => {
              setLostLocation(e.target.value);
              if (clientErrors.lostLocation)
                setClientErrors((p) => ({ ...p, lostLocation: undefined }));
            }}
            placeholder="e.g., Central Library, 2nd Floor"
            className={`input-field ${errors.lostLocation ? 'input-error' : ''}`}
          />
          {errors.lostLocation && (
            <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.lostLocation}</p>
          )}
        </div>

        <div>
          <label htmlFor="dateLost" className="mb-1.5 block text-sm font-semibold text-slate-800">
            Date Lost <span className="text-rose-500">*</span>
          </label>
          <input
            id="dateLost"
            type="date"
            max={getTodayIsoDate()}
            value={dateLost}
            onChange={(e) => {
              setDateLost(e.target.value);
              if (clientErrors.dateLost) setClientErrors((p) => ({ ...p, dateLost: undefined }));
            }}
            className={`input-field ${errors.dateLost ? 'input-error' : ''}`}
          />
          {errors.dateLost && (
            <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.dateLost}</p>
          )}
        </div>
      </div>

      {/* Optional Reward */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent-100 text-accent-600">
              <Gift className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Reward Offer <span className="font-normal text-slate-500">(Optional)</span>
              </h3>
              <p className="text-xs text-slate-500">
                You may optionally offer a thank-you reward for returning this item.
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => {
                setOfferReward(false);
                setRewardAmount('');
                setClientErrors((p) => ({ ...p, rewardAmount: undefined }));
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                !offerReward
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              No Reward
            </button>
            <button
              type="button"
              onClick={() => setOfferReward(true)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                offerReward
                  ? 'bg-accent-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Offer Reward
            </button>
          </div>
        </div>

        {offerReward && (
          <div className="mt-4">
            <label
              htmlFor="rewardAmount"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Reward Amount ({CURRENCY_SYMBOL})
            </label>
            <div className="relative max-w-xs">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-500">
                {CURRENCY_SYMBOL}
              </span>
              <input
                id="rewardAmount"
                type="number"
                min="1"
                step="any"
                value={rewardAmount}
                onChange={(e) => {
                  setRewardAmount(e.target.value);
                  if (clientErrors.rewardAmount)
                    setClientErrors((p) => ({ ...p, rewardAmount: undefined }));
                }}
                placeholder="500"
                className={`input-field pl-8 ${errors.rewardAmount ? 'input-error' : ''}`}
              />
            </div>
            {errors.rewardAmount && (
              <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.rewardAmount}</p>
            )}
            <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-500">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              Foundry does not process payments. Any reward is arranged directly between you and the
              finder via email.
            </p>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="btn-secondary"
          >
            Cancel
          </button>
        )}
        <button type="submit" disabled={submitting} className="btn-primary px-6 py-2.5">
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {isEdit ? 'Save Changes' : 'Publish Lost Item Report'}
        </button>
      </div>
    </form>
  );
}
