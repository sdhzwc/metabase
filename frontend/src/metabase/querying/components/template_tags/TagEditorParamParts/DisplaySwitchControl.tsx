import { useId } from "react";
import { t } from "ttag";

import { LabelWithInfo } from "metabase/common/components/LabelWithInfo";
import { Flex, Switch, Text } from "metabase/ui";

export function DisplaySwitchControl({
  checked,
  disabled,
  onChange,
}: {
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();
  const descriptionId = `${id}-description`;
  return (
    <Flex gap="sm" mt="md">
      <Switch
        id={id}
        aria-describedby={descriptionId}
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.currentTarget.checked)}
      />
      <div>
        <LabelWithInfo label={t`Display switch`} htmlFor={id} />
        <Text id={descriptionId} mt="sm" lh={1.2}>
          {disabled
            ? t`Only non-required variables used exclusively in optional SQL clauses can use this switch.`
            : t`When enabled, this variable moves from the top parameter bar to the Display switches panel.`}
        </Text>
      </div>
    </Flex>
  );
}
