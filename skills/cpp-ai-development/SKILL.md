---
name: cpp-ai-development
description: Write fast, safe modern C++ (C++17/20) for AI and computer-vision workloads such as ONNX Runtime or LibTorch inference, OpenCV pre/post-processing, CMake builds, SIMD and multithreading, and Python bindings with pybind11. Use when the user builds or optimises a C++ inference pipeline, integrates a model into a native app, debugs crashes or leaks, or sets up a cross-platform CMake project.
license: MIT
compatibility: C++17 or newer, CMake 3.21+. GCC 11+, Clang 14+ or MSVC 2022.
metadata:
  title: "C++ AI Development"
  version: "1.0.0"
  author: "Nheb Panha"
  category: "ai"
  tags: "cpp, ai, onnx, opencv, cmake, inference, performance"
---

# C++ for AI and computer vision

Correctness first, then measure, then optimise the measured hot path.

## Project setup (CMake)

```cmake
cmake_minimum_required(VERSION 3.21)
project(vision_infer LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

find_package(OpenCV REQUIRED COMPONENTS core imgproc imgcodecs)
find_package(onnxruntime REQUIRED)

add_library(infer src/model.cpp src/preprocess.cpp)
target_include_directories(infer PUBLIC include)
target_link_libraries(infer PUBLIC opencv_core opencv_imgproc onnxruntime::onnxruntime)
target_compile_options(infer PRIVATE
  $<$<CXX_COMPILER_ID:MSVC>:/W4 /permissive->
  $<$<NOT:$<CXX_COMPILER_ID:MSVC>>:-Wall -Wextra -Wpedantic>)

add_executable(app src/main.cpp)
target_link_libraries(app PRIVATE infer)
```

- Use targets and `target_*` commands, never global `include_directories`.
- Manage dependencies with vcpkg or Conan; pin versions.
- Provide `Debug` with sanitizers: `-fsanitize=address,undefined` (GCC/Clang).

## Code rules

- RAII for every resource: `std::unique_ptr`, `std::vector`, scoped locks. No naked `new`/`delete`.
- Pass large inputs as `std::span<const T>` / `const T&`; return by value (move semantics).
- `const` and `noexcept` where true. `[[nodiscard]]` on functions whose result matters.
- Errors: exceptions at API boundaries or `std::expected` (C++23) / a `Result` type. Never ignore return codes from C APIs.
- No undefined behaviour: check bounds at boundaries, avoid signed overflow, initialise everything.

## Inference with ONNX Runtime

```cpp
class Model {
public:
  explicit Model(const std::filesystem::path& path)
      : env_(ORT_LOGGING_LEVEL_WARNING, "infer"), session_(nullptr) {
    Ort::SessionOptions opts;
    opts.SetIntraOpNumThreads(static_cast<int>(std::thread::hardware_concurrency()));
    opts.SetGraphOptimizationLevel(GraphOptimizationLevel::ORT_ENABLE_ALL);
    session_ = Ort::Session(env_, path.c_str(), opts);
  }

  [[nodiscard]] std::vector<float> run(std::span<const float> input, std::array<int64_t, 4> shape) {
    auto mem = Ort::MemoryInfo::CreateCpu(OrtArenaAllocator, OrtMemTypeDefault);
    auto tensor = Ort::Value::CreateTensor<float>(mem, const_cast<float*>(input.data()), input.size(), shape.data(), shape.size());
    const char* in[] = {"input"};
    const char* out[] = {"output"};
    auto result = session_.Run(Ort::RunOptions{nullptr}, in, &tensor, 1, out, 1);
    const auto* data = result[0].GetTensorData<float>();
    const auto count = result[0].GetTensorTypeAndShapeInfo().GetElementCount();
    return {data, data + count};
  }

private:
  Ort::Env env_;
  Ort::Session session_;
};
```

- Create the session once and reuse it; sessions are thread-safe for `Run`.
- Read input/output names from the model (`GetInputNameAllocated`) instead of hard-coding them in production.
- Check the model's expected layout (NCHW vs NHWC), color order (RGB vs BGR) and normalisation.

## Pre-processing with OpenCV

```cpp
cv::Mat to_nchw_float(const cv::Mat& bgr, cv::Size size) {
  cv::Mat resized, rgb, f32;
  cv::resize(bgr, resized, size, 0, 0, cv::INTER_LINEAR);
  cv::cvtColor(resized, rgb, cv::COLOR_BGR2RGB);
  rgb.convertTo(f32, CV_32F, 1.0 / 255.0);
  return cv::dnn::blobFromImage(f32); // 1x3xHxW
}
```

## Performance

1. Build `Release` with `-O3 -march=native` only for local benchmarks; ship a portable baseline.
2. Measure with a benchmark (Google Benchmark) and a profiler (perf, VTune, Visual Studio profiler) before changing code.
3. Avoid per-frame allocations: reuse buffers.
4. Batch inputs; pipeline capture, pre-processing and inference across threads with bounded queues.
5. Consider execution providers (CUDA, TensorRT, DirectML, CoreML) behind a runtime switch.

## Python bindings (pybind11)

```cpp
PYBIND11_MODULE(vision_infer, m) {
  py::class_<Model>(m, "Model")
      .def(py::init<std::string>())
      .def("run", [](Model& self, py::array_t<float, py::array::c_style> x) {
        auto buf = x.request();
        return self.run({static_cast<float*>(buf.ptr), static_cast<size_t>(buf.size)}, {1, 3, 224, 224});
      }, py::call_guard<py::gil_scoped_release>());
}
```

## Before finishing

- [ ] Builds without warnings on at least two compilers.
- [ ] ASan/UBSan clean on the test suite.
- [ ] Output matches the Python reference implementation within tolerance.
- [ ] Benchmarks recorded before/after any optimisation.
