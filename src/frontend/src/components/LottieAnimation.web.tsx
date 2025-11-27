// Web version - uses lottie-react
import React from "react";
import Lottie from "lottie-react";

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
    <Lottie
      animationData={source}
      autoplay={autoPlay}
      loop={loop}
      style={style}
    />
  );
}
