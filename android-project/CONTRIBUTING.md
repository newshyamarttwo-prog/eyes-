# Contributing to EyeCare Pro

1. Fork the repository and create a feature branch (`git checkout -b feature/my-improvement`).
2. Keep UI components in `ui/screens/` and pure logic in `utils/` so unit tests remain fast and independent of Android framework mocks.
3. Never commit `google-services.json`, `*.keystore`, `*.jks`, or `local.properties`.
4. Run unit tests (`gradle testDebugUnitTest`) and lint (`gradle lintDebug`) before opening a pull request.
