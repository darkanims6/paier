import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';

void main() {
  runApp(const PaierMobileApp());
}

class PaierMobileApp extends StatefulWidget {
  const PaierMobileApp({super.key});

  @override
  State<PaierMobileApp> createState() => _PaierMobileAppState();
}

class _PaierMobileAppState extends State<PaierMobileApp> {
  late final WebViewController _controller;
  var _loadError = false;

  @override
  void initState() {
    super.initState();
    _controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setNavigationDelegate(
        NavigationDelegate(
          onWebResourceError: (error) {
            if (error.isForMainFrame ?? true) {
              setState(() => _loadError = true);
            }
          },
        ),
      )
      ..loadFlutterAsset('assets/web/index.html');
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Paier Demos',
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xff1d654d)),
        useMaterial3: true,
      ),
      home: Scaffold(
        body: SafeArea(
          child: _loadError
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Text('The demo could not be opened.'),
                        const SizedBox(height: 12),
                        FilledButton(
                          onPressed: () {
                            setState(() => _loadError = false);
                            _controller.loadFlutterAsset('assets/web/index.html');
                          },
                          child: const Text('Try again'),
                        ),
                      ],
                    ),
                  ),
                )
              : WebViewWidget(controller: _controller),
        ),
      ),
    );
  }
}
