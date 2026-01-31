# Compare Lab UI Flow

## User Interaction Flows

### Flow 1: Viewing Full-Size Image

```
User left-clicks image
    ↓
handleImageClick(slot, index)
    ↓
setSelectedImageModal({ imageBase64, backend, index })
    ↓
Modal renders with:
  - Dark backdrop (90% opacity)
  - Full-size image (max 90vh)
  - Backend label with color
  - Close button
    ↓
User clicks backdrop or Close button
    ↓
setSelectedImageModal(null)
    ↓
Modal closes
```

### Flow 2: Rating an Image (Thumbs Up/Down)

```
User clicks thumbs up/down button
    ↓
handleRatingClick(index, rating)
    ↓
setRatingModalIndex(index)
setTempRating(rating)
setTempRatingReason(null)
    ↓
Rating reason modal opens with contextual options:
  - Thumbs Up: Quality, Accuracy, Composition, Colors, Details, Style
  - Thumbs Down: Quality, Inaccurate, Composition, Colors, Artifacts, Boring
    ↓
User selects a reason
    ↓
setTempRatingReason(reason.value)
    ↓
User clicks "Save Rating"
    ↓
handleSaveRating()
    ↓
Updates slot with:
  - rating: "thumbs_up" | "thumbs_down"
  - ratingReason: selected reason
    ↓
Rating displays on card:
  - Colored border (green/red)
  - Reason label below buttons
```

### Flow 3: Selecting a Winner

```
User clicks "Select Winner" button
    ↓
handleSelectWinner(index)
    ↓
Updates slot with:
  - rating: "thumbs_up"
    ↓
Card shows winner state:
  - Thumbs up highlighted
  - Button shows "✓ Winner"
  - Full opacity on winner button
```

## Component State

```typescript
// Image modal state
selectedImageModal: {
  imageBase64: string;
  backend: ImageGenBackend;
  index: number;
} | null

// Rating modal state
ratingModalIndex: number | null
tempRating: "thumbs_up" | "thumbs_down" | null
tempRatingReason: string | null

// Slot state (per image)
slots: Array<{
  backend: ImageGenBackend;
  imageBase64: string | null;
  imagePath: string | null;
  isLoading: boolean;
  error: string | null;
  generationTime: number | null;
  rating: "thumbs_up" | "thumbs_down" | null;
  ratingReason: string | null;
}>
```

## Visual States

### Image Card States

1. **Loading**: Spinner animation, no interactions
2. **Error**: Warning icon, error message, no interactions
3. **Ready**: Image displayed, clickable, rating buttons visible
4. **Hover**: Scale(1.02), cursor pointer
5. **Rated**: Colored border on rating button, reason displayed
6. **Winner**: "✓ Winner" label, thumbs up auto-selected

### Modal States

1. **Image Modal**: Full-screen overlay, large image, close button
2. **Rating Modal**: Center dialog, reason options, save/cancel buttons
3. **Closed**: No modals visible

## Color Coding

- **OpenAI**: #10a37f (teal)
- **ComfyUI**: #ff6b35 (orange)
- **Gemini**: #4285f4 (blue)
- **Thumbs Up**: #10a37f (green)
- **Thumbs Down**: #ef4444 (red)

## Keyboard Shortcuts (Future Enhancement)

Potential future additions:
- Escape: Close modals
- Left/Right arrows: Navigate between full-size images
- 1-6 keys: Quick reason selection in rating modal
