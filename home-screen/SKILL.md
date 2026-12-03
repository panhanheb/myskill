---
name: home-screen
description: How the Red Ant Express customer Home screen (tab 0) is built and configured — HomeBloc, the 9 parallel homepage sections, quick actions, services grid, theme background, refresh/retry. Use when changing, debugging, reordering, or adding a section to the Home screen, or touching any v2/ecm/homepage/* endpoint.
---

# Home Screen (Red Ant Express)

## Where things live

| Concern | Path |
|---|---|
| Screen | `lib/views/home_screen/home_screen.dart` |
| Section widgets | `lib/views/home_screen/widgets/*` |
| Header + quick actions | `lib/views/home_screen/widgets/sliver_appbar_flexible_space_bar_widget.dart` |
| Services grid (module navigation) | `lib/views/home_screen/widgets/home_services.dart` |
| Bloc / events / states | `lib/logic/bloc/home_bloc/{home_bloc,home_event,home_state}.dart` |
| Section status type | `lib/data/service/sectionStatus.dart` (`Section<T>`, `SectionStatus { loading, success, failure }`) |
| Models | `lib/data/models/home_model/*` (+ `theme_ui_model/home_them_model.dart`) |
| Network | `lib/data/service/app_services.dart` (`AppService`), `dio_client.dart` |
| Endpoints | `lib/utils/constants/api_endpoint.dart` (`homeAction`, `homeService`, `homeSlider`, `homeTopBrand`, `homeSpecialOffer`, `homeDiscoverDiscount`, `homeTrendingProduct`, `homeYourRecentOrder`, `homeWhatsNew`, `getThemeUI`) |
| Shimmers | `lib/views/home_screen/shimmer_home_screen/*`, `lib/utils/shimmer_ui/shimmer_*_widget.dart` |
| Error / Retry UI | `lib/views/widgets/error_widgets/handle_error_widget.dart` |
| Translations | `lib/languages/english.dart` (`trEN`), `khmer.dart` (`trKM`) — GetX `.tr`, English text is the key |

## Architecture (important)

- **No repository layer.** `HomeBloc` calls `AppService` directly through its private `_get<T>()` helper. It throws when the response body's `status != 200`, even if HTTP was 200, then calls `fromJson(data)`.
- **`HomeBloc` is global.** It is provided once in the root `MultiBlocProvider` in `lib/main.dart`, not by the router. It outlives the Home tab, which is rebuilt with a `UniqueKey()` in `lib/views/main_screen/main_screen.dart`, so it may still hold old state.
- **Routing:** there are no named routes. Navigate with `ConfigRouter.pushPageAnimation(context, Widget)` (also `pushPageNotAnimation`, `pushPageDialog`, `pushPageAndRemoveUntilAnimation`) from `lib/routes/config_router.dart`.
- **URL:** `ConfigReader.rootApi() + endpoint`. The root comes from `lib/configs/*_config.json` for each flavor (sit/uat/preprod/prod). `Authorization` is `getToken()`, which returns `"Bearer <token>"`.

### Events and states
- `GetHomeEvent{lat, lng, loadingStyle}` uses `transformer: restartable()` and a Dio `CancelToken`. A new fetch cancels the old one.
  - `loadingStyle` is one of `"loading"` (first load or Retry), `"refresh"` (pull-to-refresh), or `"quiet"`/`""` (background reload). A quiet reload happens when the GPS position moves 0.2 km or more.
  - lat/lng are **Strings**, taken from the global `userCurrentLocation`.
- `RefreshHomeEvent` only rebuilds the header. `GetAreaEvent` is used by the account screen. `GetStoreNearByEvent` has **no handler** (dead code).
- **States:** `HomeInitial`, `GetHomeLoadingState`, `RefreshHomeLoadingState`, `GetHomeFailedState{title, description, statusCode}` (only when the userId lookup fails), `GetHomeDataSuccessState`, `GetAreaSuccessState`, `RefreshHomeState`.
- `GetHomeDataSuccessState` has one `Section<T>` per section, plus `.loading()`, `copyWith`, and a hand-maintained **`_all`** list. `_all` drives `isAnyLoading / isAllDone / isAllFailed / isAllLoading / firstFailure`.

### Fetch flow (`_fetchHomeData`)
1. Emit the skeleton `GetHomeDataSuccessState.loading()`.
2. Run all section fetches with `Future.wait([run(fetch, (s, x) => s.copyWith(field: x)), ...])`.
3. Each section emits **as soon as it lands** (`push()`, guarded by `emit.isDone`).
4. Error handling:
   - `CancelledException` is ignored.
   - `ApiException` becomes `Section.failure(title, description, statusCode)`.
   - A malformed `result` throws in `fromJson`, and that section **quietly disappears**.

## How the screen renders

- One `BlocConsumer<HomeBloc, HomeState>`. `buildWhen` skips `RefreshHomeState` and `GetAreaSuccessState`. **Side effects go in the listener, not the builder.** The listener applies the logo, live chat, and KHR rate from `ServicesModel`, and is gated by `_sideEffectsDone`.
- `ShimmerHomeScreen` shows for `HomeInitial` or `GetHomeLoadingState`, or when there is no cached data yet.
- Layout: `Dragball` (live chat) → `RedAntPullToRefresh` → `CustomScrollView` (`SliverAppBar` + `_bodySlivers(state, home)`).
- **Section order is hardcoded in `_bodySlivers`.** It is not server-driven. The order is: services, slider, top brands, special offer, discover discount, trending, recent orders, what's new. The server can only hide a section by returning an empty list. A failed section renders `SizedBox.shrink()` and there is no per-section retry.
- `_section<T>(section:, skeleton:, onSuccess:)` wraps each section in `_CachedSection`. It rebuilds only when the `Section` instance changes (`identical`) or the screen size changes. What's New returns a sliver itself, so it uses `_CachedSection` directly.
- **Whole-screen error:** `_errorBox` uses `HandleErrorWidget`, which shows `NoInternetWidget` or `ErrorScreenWidget` with Retry. It appears on `GetHomeFailedState` or when `home.isAllFailed`. Retry calls `_loadHome(loadingStyle: "loading")`.
- **Pull-to-refresh** (`_onRefreshData`) first refetches the theme background, then calls `_loadHome("refresh")`.
  - `_pullController.complete()` runs only when `isAllDone`; `fail()` runs on `GetHomeFailedState`.
  - During a refresh or quiet reload, the old cards stay until every section is done (`_keepCurrentCards`).
- No pagination.

### Theme / background
`AppFunctions().getBackgroundHomeScreen()` (`lib/utils/app_functions/`) calls `getThemeUI` with `type=background_skin` and parses `HomeThemeModel`. It sets the globals `bgBackgroundHomeScreen` / `bgBackgroundHomeColor`. It runs at splash and on pull-to-refresh, and **no cubit is involved**.

### Quick actions (header)
- Taps are mapped by a **substring of the English `icon_name`**: `favorit`, `pay`/`wallet`, `coin`, `coupon`/`voucher`. A new action type needs a new branch there, otherwise it is drawn but can't be tapped.
- The label is `iconNameKh` when `lan != "en"`. This is server text, so **don't use `.tr`** (`translate: false`).

### Services grid
`home_services.dart` switches on `Constant.*Type` and goes to the Food / Grocery / Express / Shop / Taxi / Booking / Flower / Pharmacy module screens. Unknown types go to `ComingSoonScreen`.
- Taxi shows coming-soon in prod/preprod.
- Guests get `showDialogAskForLogin` for Express and Taxi.

### Section tap targets

| Section | Goes to |
|---|---|
| Slider, Top Brands | `StoreDetailDynamicScreen` or `StoreDetailFixedSideBarScreen`, chosen by `userGlobalStoreTheme` (see the `store-detail` skill) |
| Special Offer | `SpecialOfferDetailScreen` |
| Discount | `DiscoverDiscountCodeScreen` / `DiscoverDiscountDetailScreen` |
| Trending, Recent Orders | `ProductDetailScreen` |
| What's New | `WhatNewDetailScreen` |

## Recipe: add a new Home section

1. **Endpoint.** `static String homeFoo = "v2/ecm/homepage/getFoo";` in `api_endpoint.dart`.
2. **Model.** `lib/data/models/home_model/home_foo_model.dart`: `HomeFooModel{int status; List<ResultFooModel> dataFoo}` with `factory fromJson` reading `json["result"]`. Give leaf fields defaults (`?? ""`, `?? 0`) and add `toJson`. **Make the outer list null-safe** (`json["result"] == null ? [] : List.from(...)`). Most existing models are not, which is why a bad payload makes a section vanish.
3. **Bloc** (`home_bloc.dart`):
   ```dart
   Future<HomeFooModel> _fetchFoo({required CancelToken token}) =>
       _get(endPoint: ApiEndpoint.homeFoo, fromJson: HomeFooModel.fromJson, token: token);
   // in the Future.wait list:
   run(_fetchFoo(token: cancelToken), (s, x) => s.copyWith(foo: x)),
   ```
4. **State** (`home_state.dart`). Update **all five** places: the field `Section<HomeFooModel> foo`, the constructor, `.loading()`, `copyWith`, and **`_all`**. If you forget `_all`, pull-to-refresh completes too early and `isAllFailed` is wrong.
5. **Widget.** `lib/views/home_screen/widgets/foo_widget.dart`, with a title like `AppTitleWidget(title: "Foo".tr)`. Navigate with `ConfigRouter.pushPageAnimation`.
6. **Shimmer.** `lib/utils/shimmer_ui/shimmer_home_foo_widget.dart`. Optionally add it to `ShimmerHomeRefreshScreen`.
7. **Place it** in `_bodySlivers` at the position you want:
   ```dart
   _section(section: home.foo, skeleton: const ShimmerHomeFooWidget(),
     onSuccess: (d) => d.dataFoo.isEmpty ? const SizedBox.shrink() : FooWidget(data: d)),
   ```
8. **Translations.** Add the title key to both `trEN` and `trKM`.

## Gotchas
- `copyWith` must return the **same** `Section` instances for unchanged fields, or `_CachedSection` caching breaks and every section rebuilds.
- Never emit after the handler finishes. Keep the `emit.isDone` guard.
- The slider autoplays only while the Home tab is active and no route covers it (`BlocSelector<BottomNavCubit>` + `TickerMode`). Keep that if you change the slider.
- `HomeBloc` doesn't use `getAllPopularMenu`, `getPromotionBanner` or `deliveryTo`. Those belong to `food_module_bloc`, `promotion_banner_bloc` and `delivery_to_bloc`.
- Check both flavors' behavior (prod/preprod vs sit/uat), because some navigation is gated by environment.
