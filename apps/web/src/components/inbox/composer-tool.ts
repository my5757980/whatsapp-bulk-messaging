/**
 * The composer's tool buttons (feature 012, T034): an icon and the label. In a narrow composer (under
 * 34rem, such as a 1280 px laptop with all three live chat panes, or a phone) the label stays for screen
 * readers only and a tooltip names the tool, so the whole toolbar fits on one row. The queries name the
 * composer's own container, so the same buttons elsewhere keep their labels.
 */
export const COMPOSER_CONTAINER = '@container/composer';
export const TOOL_BUTTON = '@max-[34rem]/composer:w-11 @max-[34rem]/composer:px-0 lg:@max-[34rem]/composer:w-9';
export const TOOL_LABEL = '@max-[34rem]/composer:sr-only';
export const TOOL_ICON = 'h-4 w-4 shrink-0';
