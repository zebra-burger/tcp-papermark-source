import { useEffect, useRef, useState } from "react";

import { useTeam } from "@/context/team-context";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from "lucide-react";
import { Document, Page, pdfjs } from "react-pdf";

import { useSafePageViewTracker } from "@/lib/tracking/safe-page-view-tracker";
import { getTrackingOptions } from "@/lib/tracking/tracking-config";

import Nav from "@/components/view/nav";

import { AwayPoster } from "./away-poster";

pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

export default function PDFViewer(props: any) {
  const { isPreview, linkId, documentId, viewId } = props.navData;

  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState<number>(1); // start on first page
  const [loading, setLoading] = useState(true);
  const [pageWidth, setPageWidth] = useState(0);
  // Aspect ratio (width/height) of the current page, used to fit the whole
  // page within the viewport instead of rendering at full window width.
  const [pageAspect, setPageAspect] = useState<number | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [viewport, setViewport] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  const startTimeRef = useRef(Date.now());
  const pageNumberRef = useRef<number>(pageNumber);
  const visibilityRef = useRef<boolean>(true);
  const teamInfo = useTeam();
  const {
    trackPageViewSafely,
    resetTrackingState,
    startIntervalTracking,
    stopIntervalTracking,
    getActiveDuration,
    isInactive,
    updateActivity,
  } = useSafePageViewTracker({
    ...getTrackingOptions(),
    externalStartTimeRef: startTimeRef,
  });

  // Update the previous page number after the effect hook has run
  useEffect(() => {
    pageNumberRef.current = pageNumber;
  }, [pageNumber]);

  // Start interval tracking when component mounts or page changes
  useEffect(() => {
    const trackingData = {
      linkId: linkId,
      documentId: documentId,
      viewId: viewId,
      pageNumber: pageNumberRef.current,
      versionNumber: props.versionNumber,
      isPreview: isPreview,
    };

    startIntervalTracking(trackingData);

    return () => {
      stopIntervalTracking();
    };
  }, [
    pageNumber,
    linkId,
    documentId,
    viewId,
    props.versionNumber,
    isPreview,
    startIntervalTracking,
    stopIntervalTracking,
  ]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        visibilityRef.current = true;
        resetTrackingState();

        // Restart interval tracking
        const trackingData = {
          linkId: linkId,
          documentId: documentId,
          viewId: viewId,
          pageNumber: pageNumberRef.current,
          versionNumber: props.versionNumber,
          isPreview: isPreview,
        };
        startIntervalTracking(trackingData);
      } else {
        visibilityRef.current = false;
        stopIntervalTracking();

        // Track final duration using activity-aware calculation
        const duration = getActiveDuration();
        trackPageViewSafely(
          {
            linkId: linkId,
            documentId: documentId,
            viewId: viewId,
            duration: duration,
            pageNumber: pageNumberRef.current,
            versionNumber: props.versionNumber,
            isPreview: isPreview,
          },
          true,
        );
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [
    pageNumber,
    linkId,
    documentId,
    viewId,
    props.versionNumber,
    isPreview,
    trackPageViewSafely,
    resetTrackingState,
    startIntervalTracking,
    stopIntervalTracking,
    getActiveDuration,
  ]);

  useEffect(() => {
    if (numPages > 0) {
      updateNumPages(numPages);
    }
  }, [numPages]); // monitor numPages for changes

  function onDocumentLoadSuccess({
    numPages: nextNumPages,
  }: {
    numPages: number;
  }) {
    setNumPages(nextNumPages);
  }

  // Send the last page view when the user leaves the page
  // duration is measured in milliseconds
  useEffect(() => {
    const handleBeforeUnload = () => {
      stopIntervalTracking();
      const duration = getActiveDuration();
      trackPageViewSafely(
        {
          linkId: linkId,
          documentId: documentId,
          viewId: viewId,
          duration: duration,
          pageNumber: pageNumberRef.current,
          versionNumber: props.versionNumber,
          isPreview: isPreview,
          dataroomId: props?.navData?.dataroomId || undefined,
        },
        true,
      );
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [
    linkId,
    documentId,
    viewId,
    props.versionNumber,
    isPreview,
    trackPageViewSafely,
    stopIntervalTracking,
    getActiveDuration,
  ]);

  function onPageLoadSuccess(page: any) {
    // Capture the page's intrinsic aspect ratio so we can fit it to the screen.
    const w = page?.originalWidth ?? page?.width;
    const h = page?.originalHeight ?? page?.height;
    if (w && h) {
      setPageAspect(w / h);
    }
    setPageWidth(window.innerWidth);
    setLoading(false);
  }

  // Track the available viewport (full width, minus the 64px nav) so the page
  // can be fit-to-screen and re-fit on window resize.
  useEffect(() => {
    const updateViewport = () =>
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight - 64,
      });
    updateViewport();
    window.addEventListener("resize", updateViewport);
    return () => window.removeEventListener("resize", updateViewport);
  }, []);

  const zoomIn = () => setZoom((z) => Math.min(Math.round((z + 0.25) * 100) / 100, 3));
  const zoomOut = () =>
    setZoom((z) => Math.max(Math.round((z - 0.25) * 100) / 100, 0.5));
  const resetZoom = () => setZoom(1);

  const options = {
    cMapUrl: "cmaps/",
    cMapPacked: true,
    standardFontDataUrl: "standard_fonts/",
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      switch (event.key) {
        case "ArrowRight":
          goToNextPage();
          break;
        case "ArrowLeft":
          goToPreviousPage();
          break;
        default:
          break;
      }
    };

    // when the component mounts, attach the event listener
    document.addEventListener("keydown", handleKeyDown);

    // when the component unmounts, detach the event listener
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [pageNumber]);

  // Go to next page
  function goToNextPage() {
    if (pageNumber >= numPages!) return;
    setPageNumber((prevPageNumber) => prevPageNumber + 1);
  }

  function goToPreviousPage() {
    if (pageNumber <= 1) return;
    setPageNumber((prevPageNumber) => prevPageNumber - 1);
  }

  async function downloadfile(e: React.MouseEvent<HTMLButtonElement>) {
    try {
      //get file data
      const response = await fetch(props.file);
      const fileData = await response.blob();

      //create <a/> to download the file
      const a = document.createElement("a");
      a.href = window.URL.createObjectURL(fileData);
      a.download = props.name;
      document.body.appendChild(a);
      a.click();

      //clean up used resources
      document.body.removeChild(a);
      window.URL.revokeObjectURL(a.href);
    } catch (error) {
      console.error("Error downloading file:", error);
    }
  }

  async function updateNumPages(numPages: number) {
    await fetch(`/api/teams/${teamInfo?.currentTeam?.id}/documents/update`, {
      method: "POST",
      body: JSON.stringify({
        documentId: documentId,
        numPages: numPages,
      }),
      headers: {
        "Content-Type": "application/json",
      },
    });
  }

  // Fit the whole page within the viewport (bounded by both width and height),
  // then apply the zoom multiplier. Falls back to a sane width before the
  // page's aspect ratio is known.
  const fitWidth =
    pageAspect && viewport.width && viewport.height
      ? Math.min(viewport.width * 0.92, (viewport.height - 24) * pageAspect)
      : Math.max((viewport.width || pageWidth || 800) * 0.8, 390);
  const renderWidth = Math.round(Math.max(fitWidth * zoom, 200));

  return (
    <>
      <Nav
        pageNumber={pageNumber}
        numPages={numPages}
        navData={props.navData}
      />
      <div
        hidden={loading}
        style={{ height: "calc(100vh - 64px)" }}
        className="relative flex items-stretch"
      >
        {/* Prev/next overlay — clicks pass through except on the buttons */}
        <div className="pointer-events-none absolute inset-0 z-10 flex w-full items-center justify-between px-2">
          <button
            onClick={goToPreviousPage}
            disabled={pageNumber <= 1}
            className="pointer-events-auto px-2 py-24 text-gray-400 hover:text-gray-50 focus:z-20 disabled:opacity-30"
          >
            <span className="sr-only">Previous</span>
            <ChevronLeftIcon className="h-10 w-10" aria-hidden="true" />
          </button>
          <button
            onClick={goToNextPage}
            disabled={pageNumber >= numPages!}
            className="pointer-events-auto px-2 py-24 text-gray-400 hover:text-gray-50 focus:z-20 disabled:opacity-30"
          >
            <span className="sr-only">Next</span>
            <ChevronRightIcon className="h-10 w-10" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable page area (so zoomed-in pages can be panned) */}
        <div className="h-full w-full overflow-auto">
          <div className="flex min-h-full justify-center py-4">
            <Document
              file={props.file}
              onLoadSuccess={onDocumentLoadSuccess}
              options={options}
              renderMode="canvas"
              className="flex items-start"
            >
              <Page
                className="h-fit"
                key={pageNumber}
                pageNumber={pageNumber}
                renderAnnotationLayer={false}
                renderTextLayer={false}
                onLoadSuccess={onPageLoadSuccess}
                onRenderError={() => setLoading(false)}
                width={renderWidth}
              />
            </Document>
          </div>
        </div>

        {/* Zoom controls */}
        <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full bg-gray-900/80 px-1.5 py-1 text-white shadow-lg backdrop-blur">
          <button
            onClick={zoomOut}
            disabled={zoom <= 0.5}
            aria-label="Zoom out"
            className="rounded-full p-1.5 hover:bg-white/10 disabled:opacity-30"
          >
            <ZoomOutIcon className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            onClick={resetZoom}
            aria-label="Reset zoom"
            className="min-w-[3rem] rounded-full px-2 py-1 text-xs tabular-nums hover:bg-white/10"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            onClick={zoomIn}
            disabled={zoom >= 3}
            aria-label="Zoom in"
            className="rounded-full p-1.5 hover:bg-white/10 disabled:opacity-30"
          >
            <ZoomInIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <AwayPoster
          isVisible={isInactive}
          inactivityThreshold={getTrackingOptions().inactivityThreshold}
          onDismiss={updateActivity}
        />
      </div>
    </>
  );
}
