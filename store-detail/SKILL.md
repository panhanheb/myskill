---
name: store-detail
description: How the Red Ant Express Store Detail screen is built and configured — the two layout variants (dynamic vs fixed sidebar), list/grid product layout, StoreDetailBloc, category scroll-sync, cart qty buttons, coupons, reviews/overview, theme switching, error/retry. Use when changing, debugging, or opening the store detail screen, or touching v3/ecm/getStoreDetail, v3/ecm/getAllProducts, store vouchers, store reviews, or customer_theme endpoints.
---

# Store Detail Screen (Red Ant Express)

## Two screens, one feature

| Variant | Screen | App bar |
|---|---|---|
| **Dynamic** (default) | `lib/views/store_detail_screen/store_detail_dynamic_screen.dart` | `widgets/store_detail_dynamic_sliver_app_bar.dart` |
| **Fixed sidebar** | `lib/views/store_detail_fixed_sidebar_screen/store_detail_fixed_sidebar_screen.dart` (`NestedScrollView`, 94px sidebar `kSidebarWidth`) | `widgets/store_detail_fixed_sidebar_sliver_app_bar.dart` |

**The logic in these two screens is copy-pasted.** That covers the listeners, cart and payment handlers, share and favourite. **Make every behaviour change in both files.**

### How the layout is chosen (user preference, not store data)
- The layout comes from two globals in `lib/utils/global_use.dart`:
  - `userGlobalStoreTheme`: `"dynamic"` or `"fixed"` (`Constant.dynamic` / `Constant.fixed`)
  - `userGlobalLayoutType`: `"list"` or `"grid"`
- Loading order:
  1. SharedPreferences, in `MainScreen.getStoreTheme()`.
  2. Then overwritten from the server by `AppFunctions().getUserStoreTheme()`, which calls GET `ApiEndpoint.getUserStoreTheme`.
  3. Also set on login and verify-phone.
- **There are no named routes.** About 25 callers (home, cart, product detail, deep link `app_deeplink_handler.dart`, push `notification_router.dart`, …) repeat this branch. **A new entry point must copy it:**
  ```dart
  if (userGlobalStoreTheme == Constant.dynamic) {
    ConfigRouter.pushPageAnimation(context, StoreDetailDynamicScreen(shopId: id));
  } else {
    ConfigRouter.pushPageAnimation(context, StoreDetailFixedSideBarScreen(shopId: id));
  }
  ```
- **Screen args:** `shopId` (required), `refreshFavorite`, `openFromDeepLink`, `isFromReviewPayment`. If either of the last two is true, Back goes to `pushPageAndRemoveUntilAnimation(MainScreen())`.
- **Theme switcher:** `StoreAppearanceSheet` (`store_them_bottom_sheet_screen/store_theme_bottom_sheet_screen.dart`) shows a static 4-tile `storeThemeList` (`dynamic_list`, `dynamic_grid`, `fixed_list`, `fixed_grid` in `store_detail_model/store_theme_model.dart`).
  - A tap fires `SelectStoreThemeEvent`. Apply fires `UpdateUserStoreThemeEvent`, which POSTs `updateUserStoreTheme`. Guests save locally only, lower-cased.
  - If the theme changed, it pops and pushes the other screen. If only list/grid changed, it calls `onRefreshData`.
- **Inside the screen**, `_buildProducts` picks the product layout:
  - A category with `horizontal == true` is a horizontal row.
  - `"list"` uses `CartProductListDynamicWidget`.
  - Anything else uses a 2-column `MasonryGridView` of `CardProductGridDynamicWidget`.
  - The shimmer also follows `userGlobalLayoutType`.

## StoreDetailBloc (`lib/logic/bloc/store_detail_bloc/`)
- No constructor args, sealed events and states, and **no repository layer**: handlers call `AppService(...).send()` directly. **Each screen, sheet and tab creates its own instance.**
- Handler pattern: `try { response.fold(err => XxxErrorState(title, description, statusCode), ok => jsonDecode; status == 200 ? XxxLoaded : unknownError) } catch`.

| Event | Endpoint (`ApiEndpoint.*`) | States |
|---|---|---|
| `GetStoreDetailEvent(userId, shopId, customerLatLong, isRefresh)` | POST `getStoreDetailNew` (`v3/ecm/getStoreDetail`) | `GetStoreDetailLoading/Loaded(storeDetail)/ErrorState` |
| `GetAllProductsEvent(shopId)` | GET `getAllProducts` (`v3/ecm/getAllProducts`) | `GetAllProductsLoading/Loaded/ErrorState` |
| `GetCouponEvent(shopId, page, perPage)` | GET `getCouponStoreDetail` | `GetCouponLoading/Success/ErrorState` |
| `GetDataOverViewEvent(storeId, lat, lng)` | GET `getOverView` | `GetDataOverView*` |
| `GetDataOverallReViewEvent` | GET `getOverallReView` | `GetDataOverallReView*` |
| `GetDataStoreDetailProductReview{NoPage,HasPage}Event` | GET `getStoreDetailProductReView` | `...ProductReViewSuccess` (`copyWith` appends the next page) |
| `SelectStoreThemeEvent` / `UpdateUserStoreThemeEvent` | `updateUserStoreTheme` | `SelectStoreThemeState` / `UpdateUserStoreTheme*` |
| `RefreshScreenEvent` | none | `RefreshScreenState`, used as a `setState` |

- **Legacy or unused here:** `StoreThemeEvent`, `ManageScroll*Event`, `SelectCouponEvent`, `ApiEndpoint.storeTheme`, `storeChecker` / `AppFunctions.getStoreChecker`.
- **Owned by other blocs:** cart (`product_cart_bloc`), favorite (`favorite_bloc`), sub-store (`getViewSubStore`), product detail.
- `GetStoreDetailEvent` **injects placeholder coupons** (`couponId: 0`, `amount: "No coupons"`) for a missing percentage, amount or delivery type. The app bar renders these as `CardNoCouponWidget`.

### Models
- `store_detail_model/store_detail_model.dart`: `StoreDetailResult{shop: StoreModel, coupons, deliveryDiscount, categoryList}`.
- `store_detail_model/data_products_model.dart`: `DataProductsModelResult{categoryId, categoryKey, names, horizontal, products}`. `ProductsModel.qty` and `additionalNote` are **mutable** and get overwritten from the cart.
- Reviews: `shop_model/store_detail_{overall,product}_review_model.dart`.

## Data flow (dynamic screen)
1. `initState` creates its own `StoreDetailBloc`, `ProductCartBloc` and `FavoriteBloc` (provided with `BlocProvider.value`). It then calls `_fetchStoreDetail()` and attaches `CategoryScrollSync`.
2. The listener on `GetStoreDetailLoadedState` sets `shop`, `coupons` and `categories`, then calls `_buildChipKeys()` and `_rebuildCategorySectionMap()`, then dispatches `GetAllProductsEvent`.
3. The products `BlocConsumer` on `GetAllProductsLoadedState` sets `dataProducts`, then calls `_applyCartToProducts()`, `_categorySync.syncSections(n)` and `_getProductCart()`.
4. The `ProductCartBloc` listener:
   - On `GetCartSuccessState`: fills `cartList`, applies qty, resets `isProcessing`, and runs the cart-card animation.
   - On add, qty-change or delete success: calls `refreshOtherData()` (the global cart and `CountDataBloc`), then reads the cart again.

**Sliver tree:**
- `StoreDetailDynamicSliverAppBar`. It gets a `StoreHeaderVM` mapped by `_headerMapDataStore()` and contains:
  - banner, logo and `StatsRowWidget`
  - "See all stores" when `isSingle != 1`
  - a coupon row that opens `CouponBottomSheet`
  - a pinned category chip bar
- Then a `SliverList` with one section per category, keyed by `_categorySync.keyFor(i)`, and a tail spacer.
- A `Positioned` payment bar (`_buildButtonPayment`) sits on top.

**Cart qty buttons:**
- `_onHandleTapIncrease`: when qty is 0, sends `AddProductToCartEvent(SubmitToCartModel)`; otherwise sends `IncreaseOrDecreaseQtyEvent`.
- `_onHandleTapDecrease`: when qty reaches 0, sends `DeleteCartEvent`. For the last cart line it deletes by `shopId` with an empty `cartId`.
- The `isProcessing` flag blocks double taps.

**Open / closed:**
- The header shows "Paused until…" or "Closed until…".
- The payment button shows a snackbar and does nothing when `shopStatus` is close/closed/pause/paused (`StoreStatus` enum in `global_use.dart`).

**Category scroll-sync** (`widgets/category_scroll_sync_widget.dart`, `CategoryScrollSync`):
- **Scroll → chip:** `_handleScroll` finds the section under `stickyTopOffset`.
- **Chip tap → scroll:** `scrollTo` hops through unbuilt sections of the lazy list, then animates and runs settle passes. `_runToken` cancels overlapping runs.
- `revealChip` centres the active chip.
- Two chip-key maps (pinned and scrolling copies). Chips map to sections through `_rebuildCategorySectionMap`, matched on `categoryId` and `categoryKey`.
- The active chip lives in `ValueNotifier _activeChipIndex`, so only the chip bar rebuilds.

**Sheets and tabs** (each has its own bloc instance):
- `CategoryListSheet` (`store_category_bottom_sheet_screen/`)
- `SearchProductsScreen` (gets `dataProducts`)
- `MoreOptionWidget` (info, theme, share, favourite)
- `StoreInfoScreen` (overview)
- `ReviewTapWidget` (reviews, paged)
- `CouponBottomSheet` (`store_coupon_list_screen/`)

## Loading, error, refresh
- **Shimmer:** `ShimmerStoreDetailDynamicScreen` shows while `isFetchingStoreDetail` is true. Then a list or grid product shimmer shows while `isFetchingProduct` is true. Both flags flip one way only, so a silent refresh never blanks the screen.
- **Errors:** the shared widget is `HandleErrorWidget(statusCode, onClick)` (`lib/views/widgets/error_widgets/handle_error_widget.dart`), which shows `NoInternetWidget` or `ErrorScreenWidget` with Retry. It is used for the full page, the products section, and `CouponBottomSheet`.
- **Pull-to-refresh:** `RedAntPullToRefresh` plus `_onRefresh`, with a 20s timeout. If a refresh fails while content is already showing, the content stays (`_refreshFailedWithContent`).

## Recipes
- **New API-backed section:**
  1. Add the endpoint to `api_endpoint.dart`.
  2. Add an event, its Loading/Success/Error states, and an `on<>` handler using the fold pattern above.
  3. Dispatch it from the `GetStoreDetailLoadedState` listener.
  4. Render it with a `BlocBuilder`, a shimmer, and a `HandleErrorWidget` retry.
  5. **Do the same in the fixed-sidebar screen.**
- **New sliver above the products:** insert it between the app bar and the products `BlocConsumer`. **Never put extra slivers inside the per-category list.** Section indices drive `CategoryScrollSync.keyFor` and the chip→section map.
- **New header field:** extend `StoreHeaderVM`, then `_headerMapDataStore()` in **both** screens, then the app bar's `_ExpandedContent`.
- **Header height change:** update the constants in `StoreDetailDynamicSliverAppBar` (`kToolbarBand`, `kSearch*`, `kCategory*`, `kInfoRowHeight*`), `onCollapsedHeightChanged`, and the shimmer's `cardBodyShimmer`. The sticky-line maths depends on them.
- **Conventions:**
  - Bilingual server text: `lan == "en" ? x : xKm`. Static text: `.tr` (GetX), with keys in `lib/languages/english.dart` and `khmer.dart`.
  - Colours come from `AppColorsPath`.
  - Guests are gated with `isLoginAsGuest` and `showDialogAskForLogin`.

## Known issues (as of Dec 2026) — check these before changing related code
1. **The fixed-sidebar screen has no error UI.** On `GetStoreDetailErrorState` it only calls `_pullController.fail()`, and `getDataStoreLoading` stays true, so the shimmer never goes away. A failed products load shows "Oops! No product data." with no Retry.
2. **The dynamic screen's full-page error has no app bar or back button.** Use the product-detail fix (commit `e4420d37`) as the template: wrap `HandleErrorWidget` in a `Column` with `mainAppBar`.
3. **Full-page Retry doesn't reset `isFetchingStoreDetail`.** The full shimmer doesn't return, and the screen renders with `shop == null`.
4. **`isProcessing` is only reset on `GetCartSuccessState`.** After an add or qty-change failure, the qty buttons stay locked.
5. **`cartItem!` assumes `cartList[0]`** in the qty handlers and can crash.
6. **`useCoupon == null;` (about line 1213 of the dynamic screen) is a no-op.** It was meant to be an assignment.
