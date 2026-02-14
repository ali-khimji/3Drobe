// Native (iOS/Android) version - uses lottie-react-native
import React from "react";
import LottieView from "lottie-react-native";

interface LottieAnimationProps {
  source: any;
  style?: any;
  autoPlay?: boolean;
  loop?: boolean;
}

export default function LottieAnimation({
  source,
  style,
  autoPlay = true,
  loop = true,
}: LottieAnimationProps) {
  return (
    <LottieView
      source={source}
      autoPlay={autoPlay}
      loop={loop}
      style={style}
    />
  );
}
