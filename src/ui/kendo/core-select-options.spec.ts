import { firstValueFrom } from 'rxjs';
import { FormlySelectOptionsPipe } from '@ngx-formly/core/select';

describe('core FormlySelectOptionsPipe mapProp (PR #3628)', () => {
  it('keeps extra properties produced by mapProp', async () => {
    const pipe = new FormlySelectOptionsPipe();
    const field = {
      props: {
        options: [{ name: 'A', id: 1 }],
        mapProp: (option: any) => ({
          label: option.name,
          value: option.id,
          testId: option.id,
        }),
      },
    } as any;

    const result = await firstValueFrom(
      pipe.transform(field.props.options, field),
    );

    expect(result).toEqual([{ label: 'A', value: 1, testId: 1 }]);
  });
});
