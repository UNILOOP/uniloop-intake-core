import React, { forwardRef, useMemo } from 'react';
import type { BlockRendererProps } from '../../types';
import { resolveBlockDefinition } from '../../blocks';
import { validateBlock } from '../../utils/blockAdapter';
import { useSurveyForm } from '../../context/SurveyFormContext';
import { getBlockDataForRendering } from '../../utils/abTestUtils';
import { ABTestIndicator } from '../../components/ui/ABTestIndicator';
import { localizeBlockForRendering } from '../../utils/surveyUtils';
import { findValidationRuleLink } from '../../utils/validationRuleLink';

/**
 * A component that renders different types of blocks based on their type
 */
export const BlockRenderer = forwardRef<HTMLElement, BlockRendererProps>((props, _ref) => {
  const { block, value, onChange, onBlur, error, disabled, customComponents, theme = null, isVisible } = props;
  const { analytics, enableDebug, abTestPreviewMode, language, surveyData, blockOverrides, blockDefinitionScope } = useSurveyForm();

  // Apply A/B testing variant selection if enabled
  const blockToRender = useMemo(() => {
    const selectedBlock = getBlockDataForRendering(block, analytics?.sessionId, enableDebug, abTestPreviewMode);

    return localizeBlockForRendering(selectedBlock, language, surveyData.localizations);
  }, [block, analytics?.sessionId, enableDebug, abTestPreviewMode, language, surveyData.localizations]);

  const errorLink = useMemo(
    () => findValidationRuleLink(error, block.validationRules, blockToRender.validationRules),
    [error, block.validationRules, blockToRender.validationRules],
  );

  // If the block has a visibility condition and is explicitly not visible, don't render it
  if (isVisible === false) {
    return null;
  }

  // Common props for all renderers
  const validationError = validateBlock(blockToRender);

  // Update props to use the selected variant
  const updatedProps = {
    ...props,
    block: blockToRender,
  };

  // Render A/B test indicator if debug mode is enabled and A/B testing is active
  const abTestIndicator = enableDebug && blockToRender.abTest?.enabled ? (
    <ABTestIndicator block={blockToRender} />
  ) : null;

  // A failed rule can carry a link, e.g. a way out when an answer disqualifies
  const errorLinkElement = errorLink ? (
    <a
      href={errorLink.url}
      target="_top"
      rel="noopener"
      data-validation-link=""
      className="mt-2 inline-block text-sm font-medium underline underline-offset-2"
    >
      {errorLink.text}
    </a>
  ) : null;

  // If there's a custom component for this block type, use it
  if (!blockDefinitionScope && customComponents && customComponents[blockToRender.type]) {
    const CustomComponent = customComponents[blockToRender.type] as React.FC<BlockRendererProps>;
    return (
      <>
        {abTestIndicator}
        <CustomComponent {...updatedProps} />
        {errorLinkElement}
      </>
    );
  }

  // Check if we have a unified block definition with renderBlock method
  const blockDefinition = resolveBlockDefinition(blockToRender.type, blockOverrides, blockDefinitionScope);
  if (blockDefinitionScope && !blockDefinition) {
    return <p role="alert">This part of the form is unavailable. Please reload the page or contact your care team.</p>;
  }
  if (blockDefinition?.renderBlock) {
    return (
      <>
        {abTestIndicator}
        {blockDefinition.renderBlock(updatedProps)}
        {errorLinkElement}
      </>
    );
  }

});

BlockRenderer.displayName = 'BlockRenderer';
