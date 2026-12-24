import React from "react";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || "Something went wrong while rendering this view.",
    };
  }

  componentDidCatch(error, info) {
    console.error("VeloxPlay ErrorBoundary caught:", error, info);
  }

  handleRecover = () => {
    this.setState({ hasError: false, errorMessage: "" });
    window.location.hash = "#/home";
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "100vh",
            background: "#0b0c0f",
            color: "#ffffff",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
            textAlign: "center",
          }}
        >
          <h2 style={{ fontSize: "24px", marginBottom: "10px" }}>Something went wrong</h2>
          <p style={{ color: "#aaaaaa", marginBottom: "20px", maxWidth: "460px" }}>
            {this.state.errorMessage}
          </p>
          <button
            onClick={this.handleRecover}
            style={{
              background: "#85c026",
              color: "#0b0c0f",
              border: "none",
              borderRadius: "6px",
              padding: "12px 24px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Back to Home
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
