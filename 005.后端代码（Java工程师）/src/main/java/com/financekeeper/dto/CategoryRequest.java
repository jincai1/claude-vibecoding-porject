package com.financekeeper.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** POST/PUT /api/categories 请求体 */
public class CategoryRequest {

    @NotBlank
    @Size(max = 12, message = "分类名称过长")
    private String name;

    @NotBlank
    @Size(max = 50)
    private String icon;

    /* type 由路径/参数传入（expense/income），PUT 编辑时从库中反查 */

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getIcon() { return icon; }
    public void setIcon(String icon) { this.icon = icon; }
}
