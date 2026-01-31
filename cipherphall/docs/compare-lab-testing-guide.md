# Compare Lab Testing Guide

## Quick Start

1. Start the app: `npm run dev:tauri`
2. Navigate to: `/admin/image-compare`
3. Enter a test prompt: "A futuristic cyberpunk city at night"
4. Select 2-3 backends (e.g., OpenAI + Gemini)
5. Click "Compare Backends"

## Test Case 1: Full-Size Image Viewing

**Steps:**
1. Wait for images to generate
2. Left-click on any generated image
3. Verify modal opens with full-size image
4. Verify backend label shows at top
5. Click backdrop (black area) to close
6. Left-click image again
7. Click "Close" button to close

**Expected Results:**
- Modal opens smoothly
- Image displays at full resolution
- Backend label shows correct color (OpenAI=teal, ComfyUI=orange, Gemini=blue)
- Modal closes when clicking backdrop
- Modal closes when clicking Close button

## Test Case 2: Rating with Thumbs Up

**Steps:**
1. Click the 👍 button below any image
2. Verify rating reason modal opens
3. Check that positive reasons are shown:
   - High Quality
   - Prompt Accuracy
   - Good Composition
   - Color Palette
   - Rich Details
   - Art Style
4. Click "High Quality"
5. Click "Save Rating"
6. Verify modal closes
7. Verify 👍 button has green border
8. Verify "High Quality" appears below buttons

**Expected Results:**
- Rating modal opens centered
- Only positive reasons shown
- Selected reason is highlighted
- Rating saves successfully
- UI updates to show rating state

## Test Case 3: Rating with Thumbs Down

**Steps:**
1. Click the 👎 button below a different image
2. Verify rating reason modal opens
3. Check that negative reasons are shown:
   - Low Quality
   - Missed Prompt
   - Poor Composition
   - Bad Colors
   - Artifacts/Glitches
   - Uninspired
4. Click "Artifacts/Glitches"
5. Click "Save Rating"
6. Verify modal closes
7. Verify 👎 button has red border
8. Verify "Artifacts/Glitches" appears below buttons

**Expected Results:**
- Rating modal opens centered
- Only negative reasons shown
- Selected reason is highlighted
- Rating saves successfully
- UI updates to show rating state

## Test Case 4: Cancel Rating

**Steps:**
1. Click 👍 on any image
2. Rating modal opens
3. Click "Cancel" button
4. Verify modal closes without saving
5. Verify rating buttons remain unchanged

**Expected Results:**
- Modal closes
- No rating is saved
- UI remains in previous state

## Test Case 5: Select Winner

**Steps:**
1. Generate comparison with 2-3 images
2. Click "Select Winner" on any image
3. Verify 👍 is automatically selected (green border)
4. Verify button changes to "✓ Winner"
5. Verify button opacity is full (1.0)

**Expected Results:**
- Winner is marked with thumbs up
- Button text changes
- Visual state clearly shows winner

## Test Case 6: Change Rating

**Steps:**
1. Rate an image with 👍 and reason "High Quality"
2. Click 👎 on the same image
3. Select "Low Quality"
4. Save rating
5. Verify rating changes from 👍 to 👎
6. Verify reason updates

**Expected Results:**
- Rating can be changed
- Previous rating is replaced
- UI updates correctly

## Test Case 7: Multiple Ratings

**Steps:**
1. Generate comparison with 3 backends
2. Rate all three images differently:
   - Image 1: 👍 "High Quality"
   - Image 2: 👎 "Low Quality"
   - Image 3: "Select Winner"
3. Verify all ratings are independent
4. Verify UI shows all ratings correctly

**Expected Results:**
- Each image maintains its own rating
- No interference between ratings
- All visual states correct

## Test Case 8: Hover Effects

**Steps:**
1. Move mouse over a generated image (not loading/error)
2. Verify cursor changes to pointer
3. Verify image scales slightly (1.02)
4. Move mouse away
5. Verify image returns to normal scale

**Expected Results:**
- Cursor indicates clickable
- Smooth scale animation on hover
- Smooth return on mouse leave

## Test Case 9: Loading/Error States

**Steps:**
1. Test that loading images show:
   - Spinner
   - "Generating..." text
   - No click interaction
2. If an error occurs, verify:
   - Warning icon
   - Error message
   - No click interaction
   - No rating UI

**Expected Results:**
- Loading state is clear
- Error state is clear
- No interactions during these states

## Test Case 10: Generate Multiple Times

**Steps:**
1. Generate comparison
2. Rate some images
3. Change prompt
4. Generate again
5. Verify ratings are cleared
6. Rate new images
7. Verify new ratings work correctly

**Expected Results:**
- Old ratings don't persist to new generation
- Fresh state for each generation
- All features work consistently

## Known Limitations

1. **No Persistence**: Ratings are lost on page refresh
2. **No Export**: Can't export ratings data yet
3. **No History**: Previous comparisons not saved
4. **No Keyboard**: No keyboard shortcuts yet

## Future Enhancements

1. Database persistence for ratings
2. Export ratings to CSV/JSON
3. Comparison history view
4. Keyboard shortcuts (Escape, arrows)
5. Rating analytics/statistics
6. Batch comparison mode
