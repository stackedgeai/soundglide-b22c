# Soundglide App

## Start Development Server

```
npm run start
```

## Build iOS Release Build

```
npx expo prebuild
npm run pod-install
eas build -p ios --auto-submit
```

## Build Android Release Build

```
npx expo prebuild
npm run gradle-clean
eas build -p android --auto-submit
```

## Build iOS Simulator Build

```
npx expo prebuild
npm run pod-install
eas build -p ios --profile preview
```

## Build Android Emulator Build

```
npx expo prebuild
npm run gradle-clean
eas build -p android --profile preview
```

## Build iOS Development Build

```
npx expo prebuild
npm run pod-install
eas build -p ios --profile development
```

## Build Android Development Build

```
npx expo prebuild
npm run gradle-clean
eas build -p android --profile development
```
